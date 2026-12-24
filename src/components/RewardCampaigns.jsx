"use client";

import { useEffect, useRef, useState } from "react";
import { collection, doc, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import app, { db } from "@/lib/firebase";
import { useRestaurants } from "@/hooks/useRestaurants";
import { uploadImages } from "@/lib/catalog-images";
import { useI18n } from "@/lib/i18n";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import ImageGalleryEditor from "./ImageGalleryEditor";
import SendOfferPromotion from "./SendOfferPromotion";

const blank = {
  titleAr: "", titleEn: "", descriptionAr: "", descriptionEn: "", images: [],
  productId: "", sizeId: "", cookingId: "", branches: [], mobile: true, web: false,
  saudiOnly: true, includeBundles: true,
  minimum: 0, limit: 1, perPhone: 1, startsAt: "", endsAt: "",
};
const dateInput = ms => new Date(ms + 10800000).toISOString().slice(0, 19);
const dateMs = text => Date.parse(text + "+03:00");
const selectClass = "w-full rounded-lg border bg-background p-2";
const remaining = c => c.limit - c.reserved - c.redeemed - c.wasted - c.adjustment;

function History({ id, ar }) {
  const [events, setEvents] = useState([]);
  useEffect(() => onSnapshot(query(collection(db, "campaignHistory", id, "events"), orderBy("at", "desc"), limit(30)),
    snap => setEvents(snap.docs.map(entry => ({ ...entry.data(), id: entry.id })))), [id]);
  const actions = { create: "إنشاء", edit: "تعديل", adjust: "تصحيح", activate: "تفعيل", pause: "إيقاف", archive: "أرشفة" };
  return <div className="max-h-64 space-y-2 overflow-auto text-sm">
    {events.map(event => <div key={event.id} className="rounded-lg border p-2">
      <p>{new Date(event.at).toLocaleString(ar ? "ar-SA-u-ca-gregory" : "en", { timeZone: "Asia/Riyadh" })} · {ar ? actions[event.action] : event.action}</p>
      <p className="break-all">{event.by} {event.orderId} {event.reason}</p>
      {event.action === "adjust" && <b dir="ltr">{event.before.adjustment} → {event.after.adjustment}</b>}
    </div>)}
  </div>;
}

export default function RewardCampaigns({ campaigns, menuItems, sizes }) {
  const { locale, t } = useI18n();
  const ar = locale === "ar";
  const label = (arabic, english) => ar ? arabic : english;
  const name = item => ar ? item.nameAr : item.nameEn;
  const { restaurants } = useRestaurants();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const boundary = campaigns.flatMap(c => [c.startsAt, c.endsAt]).filter(ms => ms > now).sort((a, b) => a - b)[0];
    if (!boundary) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2147483000, Math.max(1, boundary - Date.now())));
    return () => clearTimeout(timer);
  }, [campaigns, now]);
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState("");
  const lock = useRef(false);
  const product = menuItems.find(item => item.id === form.productId);
  const change = patch => setForm(current => ({ ...current, ...patch }));
  function open(campaign, mode) {
    setError("");
    setForm(campaign ? { ...campaign, startsAt: dateInput(campaign.startsAt), endsAt: dateInput(campaign.endsAt - 1) } : blank);
    setEditor({ mode, id: mode === "create" ? doc(collection(db, "offers")).id : campaign.id,
      revision: campaign?.revision || 0 });
  }
  async function perform(action, target, values = {}) {
    if (lock.current) return;
    if (action === "edit" && target.revision > 0 && form.limit < campaigns.find(c => c.id === target.id)?.limit &&
        !window.confirm(label("تأكيد خفض الحد الإجمالي للحملة؟", "Reduce the campaign limit?"))) return;
    if (action === "delete" && !window.confirm(label("حذف الحملة نهائياً؟ ستبقى الطلبات والسجلات.", "Permanently delete this campaign? Orders and audit history will remain."))) return;
    if (action === "adjust" && !window.confirm(label("تأكيد تعديل الرصيد؟", "Confirm this adjustment?"))) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const request = { id: target.id, revision: target.revision, action, requestId: crypto.randomUUID(), ...values };
      if (action === "delete") request.confirmed = true;
      if (action === "edit" || action === "create") {
        request.settings = { ...Object.fromEntries(Object.keys(blank).map(key => [key, form[key]])),
          startsAt: dateMs(form.startsAt), endsAt: dateMs(form.endsAt) + 1000,
          images: await uploadImages(form.images, "offers") };
      }
      await httpsCallable(getFunctions(app, "europe-west1"), "campaignAdmin")(request);
      setEditor(null);
    } catch (failure) {
      setError(failure.message || t.offerSaveFailed);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const controls = [
    ["activate", label("تفعيل", "Activate")], ["pause", label("إيقاف", "Pause")],
    ["archive", label("أرشفة", "Archive")], ["delete", label("حذف نهائي", "Delete permanently")],
  ];
  const adjust = editor?.mode === "adjust";
  return <section className="space-y-3">
    <Button variant="outline" disabled={busy} onClick={() => open(null, "create")}>+ {label("حملة هدية", "Free item campaign")}</Button>
    {!editor && error && <p role="alert" className="text-destructive">{error}</p>}
    {campaigns.map(c => <article key={c.id} className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-3">
        {c.image && <img src={c.image} alt="" className="size-16 rounded-xl object-cover" />}
        <div><h2 className="font-bold">{ar ? c.titleAr : c.titleEn}</h2>
          <p className="text-sm text-muted-foreground">{c.archived ? label("مؤرشفة", "Archived") : c.exhaustedAt ? label("نفدت", "Exhausted") :
            !c.isActive ? label("متوقفة", "Paused") : now >= c.endsAt ? label("منتهية", "Expired") :
            now < c.startsAt ? label("مجدولة", "Scheduled") : label("نشطة", "Active")} · {c.mobile && label("التطبيق", "Mobile")} {c.web && label("الموقع", "Web")}</p>
          <p dir="ltr" className="text-sm">{dateInput(c.startsAt).replace("T", " ")} – {dateInput(c.endsAt - 1).replace("T", " ")} KSA</p>
        </div>
      </div>
      {c.reserved > 0 && <p className="text-xs text-muted-foreground">{label("يجب تسوية الحجوزات قبل الحذف.", "Settle outstanding reservations before deletion.")}</p>}
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {[[label("الحد", "Limit"), c.limit], [label("محجوز", "Reserved"), c.reserved], [label("مسلّم", "Redeemed"), c.redeemed],
          [label("هدر", "Wasted"), c.wasted], [label("يدوي", "Manual"), c.adjustment], [label("متبقٍ", "Remaining"), remaining(c)]].map(([title, value]) =>
          <div key={title} className="rounded-xl bg-secondary p-3"><dt className="text-xs">{title}</dt><dd className="text-xl font-bold">{value}</dd></div>)}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => open(c, "edit")}>{label("تعديل", "Edit")}</Button>
        <Button variant="outline" disabled={busy} onClick={() => open(c, "create")}>{label("نسخ", "Duplicate")}</Button>
        <Button variant="outline" disabled={busy} onClick={() => open(c, "adjust")}>{label("تصحيح الرصيد", "Adjust count")}</Button>
        {controls.filter(([action]) => !(action === "activate" && c.isActive || action === "pause" && !c.isActive || action === "archive" && c.archived))
          .map(([action, title]) => <Button key={action} variant={action === "delete" ? "destructive" : "outline"} disabled={busy || (action === "delete" && !!c.reserved)}
            onClick={() => perform(action, c)}>{title}</Button>)}
        <Button variant="ghost" onClick={() => setHistory(history === c.id ? "" : c.id)}>{label("السجل", "History")}</Button>
        {c.isActive && c.mobile && now >= c.startsAt && now < c.endsAt && remaining(c) > 0 && <SendOfferPromotion offer={c} locale={locale} />}
      </div>
      {history === c.id && <History id={c.id} ar={ar} />}
    </article>)}
    <Dialog open={!!editor} onOpenChange={open => { if (!open && !busy) setEditor(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle>{adjust ? label("تصحيح الرصيد", "Adjust count") : label("حملة هدية", "Free item campaign")}</DialogTitle>
        <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          perform(editor.mode, editor, adjust ? { reason: values.get("reason"), delta: Number(values.get("delta")), orderId: values.get("orderId").trim() } : {});
        }}>
          {adjust ? <>
            <p>{label("العدد الموجب يستهلك من المتاح والسالب يعكس تعديلاً يدوياً فقط. للطلب المحدد استخدم 1 أو ‎-1.", "Positive counts consume slots. Negative counts reverse manual entries only. For one order use 1 or -1.")}</p>
            <label>{label("العدد", "Count change")}<Input name="delta" type="number" required step="1" /></label>
            <label>{label("معرّف مستند الطلب (اختياري)", "Order document ID (optional)")}<Input name="orderId" dir="ltr" /></label>
            <label>{label("السبب", "Reason")}<Input name="reason" required maxLength={500} /></label>
          </> : <>
            <div className="grid gap-3 sm:grid-cols-2">
              {["titleAr", "titleEn", "descriptionAr", "descriptionEn"].map(key => <label key={key}>{t[key] || key}
                <Input dir={key.endsWith("Ar") ? "rtl" : "ltr"} required={key.startsWith("title")} maxLength={key.startsWith("title") ? 160 : 3000}
                  value={form[key]} onChange={e => change({ [key]: e.target.value })} /></label>)}
              {["startsAt", "endsAt"].map(key => <label key={key}>{key === "startsAt" ? label("البداية (السعودية)", "Start (KSA)") : label("النهاية (السعودية)", "End (KSA)")}
                <Input type="datetime-local" dir="ltr" required step="1" value={form[key]} onChange={e => change({ [key]: e.target.value })} /></label>)}
              {[[ "limit", label("الحد الإجمالي", "Global limit") ], ["perPhone", label("لكل رقم جوال", "Per mobile")], ["minimum", label("الحد الأدنى (ر.س)", "Minimum (SAR)")]].map(([key, title]) =>
                <label key={key}>{title}<Input required type="number" min={key === "minimum" ? 0 : 1} step={key === "minimum" ? 0.01 : 1} value={form[key]} onChange={e => change({ [key]: e.target.value === "" ? "" : Number(e.target.value) })} /></label>)}
              <label>{label("منتج الهدية", "Gift product")}<select className={selectClass} value={form.productId} required onChange={e => change({ productId: e.target.value, sizeId: "", cookingId: "" })}>
                <option value="">—</option>{menuItems.map(item => <option key={item.id} value={item.id}>{name(item)}</option>)}
              </select></label>
              {[[ "sizeId", label("الحجم", "Size"), sizes.filter(size => product?.availableSizes?.includes(size.id)) ],
                ["cookingId", label("التحضير الثابت", "Fixed preparation"), product?.cookingOptions || []]].map(([key, title, options]) =>
                options.length > 0 && <label key={key}>{title}<select className={selectClass} value={form[key] || ""} required onChange={e => change({ [key]: e.target.value })}>
                  <option value="">—</option>{options.map(item => <option key={item.id} value={item.id}>{name(item)}</option>)}
                </select></label>)}
            </div>
            <div className="flex gap-4">
              {["mobile", "web"].map(key => <label key={key}><input type="checkbox" checked={form[key]} onChange={e => change({ [key]: e.target.checked })} /> {key === "mobile" ? label("التطبيق", "Mobile") : label("الموقع", "Web")}</label>)}
            </div>
            <div className="flex flex-wrap gap-4">
              <label><input type="checkbox" checked={form.saudiOnly} onChange={e => change({ saudiOnly: e.target.checked })} /> {label("أرقام الجوال السعودية فقط", "Saudi mobiles only")}</label>
              <label><input type="checkbox" checked={form.includeBundles} onChange={e => change({ includeBundles: e.target.checked })} /> {label("تُحتسب العروض المدفوعة ضمن الحد الأدنى", "Count paid bundles toward minimum")}</label>
            </div>
            <fieldset className="flex flex-wrap gap-3"><legend>{label("الفروع (بدون تحديد = الكل)", "Branches (none selected = all)")}</legend>
              {restaurants.map(r => <label key={r.id}><input type="checkbox" checked={form.branches.includes(r.id)} onChange={e => change({ branches: e.target.checked ? [...form.branches, r.id] : form.branches.filter(id => id !== r.id) })} /> {name(r)}</label>)}
            </fieldset>
            <ImageGalleryEditor images={form.images} onChange={images => change({ images })} disabled={busy} />
            <p className="text-sm text-muted-foreground">{label("الحملات الجديدة متوقفة حتى التفعيل. التعديل لا يغيّر الحجوزات السابقة.", "New campaigns start paused. Edits preserve existing reservations.")}</p>
          </>}
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <Button disabled={busy} type="submit">{busy ? t.loading : t.save}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </section>;
}
