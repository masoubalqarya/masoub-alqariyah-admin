"use client";

import { useState } from "react";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useOffers } from "@/hooks/useOffers";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useI18n } from "@/lib/i18n";
import ReorderableList from "./ReorderableList";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";

function OfferList({ offers, ids, onChange, single, ar }) {
  const available = ids.filter(id => offers.some(offer => offer.id === id));
  const title = offer => ar ? offer.titleAr : offer.titleEn;
  return <div className="space-y-2">
    {!single && <ReorderableList items={available.map(id => offers.find(offer => offer.id === id))}
      onChange={next => onChange(next.map(offer => offer.id))}
      renderItem={offer => <div className="flex items-center justify-between gap-2">
        <span>{title(offer)}</span>
        <Button size="sm" type="button" variant="ghost" onClick={() => onChange(available.filter(id => id !== offer.id))}>{ar ? "إزالة" : "Remove"}</Button>
      </div>} />}
    <select className="w-full rounded-lg border bg-background p-2" aria-label={ar ? "العرض" : "Offer"}
      value={single ? available[0] || "" : ""} onChange={event => {
        const id = event.target.value;
        if (id) onChange(single ? [id] : [...available, id]);
      }}>
      <option value="">{ar ? "اختر عرضاً" : "Select offer"}</option>
      {offers.filter(offer => single || !available.includes(offer.id)).map(offer =>
        <option key={offer.id} value={offer.id}>{title(offer)}</option>)}
    </select>
  </div>;
}

export default function MobileLayoutEditor({ categories }) {
  const { settings, loading, error } = useAppSettings();
  const { offers: savedOffers, loading: loadingOffers } = useOffers();
  const { t, locale } = useI18n();
  const ar = locale === "ar";
  const hideTextLabel = ar ? "إخفاء النص والتظليل" : "Hide text and overlay";
  const offers = savedOffers.filter(offer => offer.mobile !== false && !offer.archived);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  if (loading || loadingOffers || error) return <p>{error ? t.catalogSaveFailed : t.loading}</p>;
  const saved = settings?.homeLayout;
  const revision = saved?.revision || 0;
  const layout = draft || saved || { hero: offers.map(offer => offer.id), sections: [], revision };
  const rows = layout.sections.filter(row => row.type !== "category" || categories.some(cat => cat.id === row.categoryId));
  for (const category of categories) {
    if (!rows.some(row => row.categoryId === category.id))
      rows.push({ id: "category:" + category.id, type: "category", categoryId: category.id });
  }
  const update = patch => { setDraft({ ...layout, sections: rows, ...patch }); setFeedback(""); };
  const edit = (id, patch) => update({ sections: rows.map(row => row.id === id ? { ...row, ...patch } : row) });
  const save = async () => {
    setBusy(true);
    try {
      await runTransaction(db, async transaction => {
        const ref = doc(db, "appSettings", "mobile");
        const current = (await transaction.get(ref)).data()?.homeLayout;
        if ((current?.revision || 0) !== layout.revision) throw new Error("conflict");
        transaction.set(ref, { homeLayout: {
          hero: layout.hero,
          heroHideText: layout.heroHideText === true,
          sections: rows,
          revision: revision + 1,
        } }, { merge: true });
      });
      setDraft(null);
      setFeedback(t.orderSaved);
    } catch { setFeedback(t.catalogSaveFailed); }
    finally { setBusy(false); }
  };
  const stale = draft && draft.revision !== revision;
  return <fieldset disabled={busy} className="space-y-4">
    <h3 className="font-bold">{ar ? "عروض خلفية الصفحة الرئيسية" : "Homepage hero offers"}</h3>
    <label className="flex items-center gap-2 text-sm">
      <Switch checked={layout.heroHideText === true} onCheckedChange={heroHideText => update({ heroHideText })} />
      {hideTextLabel}
    </label>
    <OfferList offers={offers} ids={layout.hero} onChange={hero => update({ hero })} ar={ar} />
    <h3 className="font-bold">{ar ? "الأقسام والعروض بين الأصناف" : "Categories and inline promotions"}</h3>
    <ReorderableList items={rows} onChange={sections => update({ sections })} renderItem={row => {
      if (row.type === "category") {
        const category = categories.find(cat => cat.id === row.categoryId);
        return <strong>{ar ? category.nameAr : category.nameEn}</strong>;
      }
      return <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <select className="rounded-lg border bg-background p-2" value={row.type} onChange={e => edit(row.id, { type: e.target.value, offers: e.target.value === "banner" ? row.offers.slice(0, 1) : row.offers })}>
            <option value="banner">{ar ? "إعلان منفرد" : "Banner"}</option>
            <option value="carousel">{ar ? "عروض متحركة" : "Carousel"}</option>
          </select>
          <select className="rounded-lg border bg-background p-2" value={row.shape} onChange={e => edit(row.id, { shape: e.target.value })}>
            <option value="wide">{ar ? "مستطيل" : "Horizontal"}</option>
            <option value="square">{ar ? "مربع 1:1" : "Square 1:1"}</option>
          </select>
          <Button variant="ghost" type="button" onClick={() => update({ sections: rows.filter(entry => entry.id !== row.id) })}>{ar ? "إزالة" : "Remove"}</Button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={row.hideText === true} onCheckedChange={hideText => edit(row.id, { hideText })} />
          {hideTextLabel}
        </label>
        <OfferList offers={offers} ids={row.offers} single={row.type === "banner"} onChange={ids => edit(row.id, { offers: ids })} ar={ar} />
      </div>;
    }} />
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" type="button" onClick={() => update({ sections: [...rows, { id: crypto.randomUUID(), type: "banner", shape: "wide", offers: [] }] })}>
        {ar ? "+ إضافة قسم ترويجي" : "+ Add promotion"}
      </Button>
      <Button type="button" disabled={!draft || stale || rows.some(row => row.type !== "category" && !row.offers.length)} onClick={save}>{t.save}</Button>
      <Button variant="ghost" type="button" onClick={() => { setDraft(null); setFeedback(""); }}>{stale ? t.reloadOrder : t.cancel}</Button>
    </div>
    <p role="status">{stale ? t.orderChangedElsewhere || t.reloadOrder : feedback}</p>
  </fieldset>;
}
