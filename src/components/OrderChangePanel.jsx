"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { changeExistingOrder } from "@/hooks/useOrders";
import { changeId, changeSeconds, editGroups, initialEdit, editPatch } from "@/lib/order-edit";
import { NO_SHOW_PILOT_REASON } from "@/lib/no-show-pilot";

const pilotBranchId = process.env.NEXT_PUBLIC_NO_SHOW_PILOT_BRANCH_ID?.trim();

export default function OrderChangePanel({ order, admin = false, onChanged }) {
  const { t, locale } = useI18n();
  const [now, setNow] = useState(Date.now);
  const [mode, setMode] = useState(null);
  const [draft, setDraft] = useState(() => initialEdit(order));
  const [reason, setReason] = useState("");
  const [noShow, setNoShow] = useState(false);
  const reserved = order.reward?.state === "reserved";
  const [prepared, setPrepared] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requests = useRef(new Map());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const seconds = changeSeconds(order, now);
  const allowed = order.status !== "cancelled" && (admin || seconds > 0);
  const noShowAvailable = mode === "cancel" && admin && !!pilotBranchId && order.restaurantId === pilotBranchId &&
    order.source !== "counter" && (order.paymentMethod === "cash" || order.paymentMethod === "cardOnDelivery") &&
    (order.fulfillmentType === "pickup" ? order.status === "onTheWay" : order.status === "preparing");
  const changeReason = noShow ? NO_SHOW_PILOT_REASON : reason;
  const patch = editPatch(order, draft);
  const canSave = allowed && !busy && (!reserved || mode !== "cancel" || prepared !== null) && (!noShow || noShowAvailable) &&
    (mode !== "edit" || !!patch) && (!admin || !!changeReason.trim());
  const closeForm = () => {
    setMode(null);
    setPrepared(null);
    setNoShow(false);
    setReason("");
    setError("");
  };
  const save = async () => {
    if (!canSave) return;
    setBusy(true); setError("");
    const submittedPatch = mode === "edit" ? patch : reserved ? { closure: noShow ? "noShow" : "cancelled", prepared, unpaid: true } : {};
    const key = JSON.stringify([mode, submittedPatch, changeReason]);
    if (!requests.current.has(key)) requests.current.set(key, changeId());
    try { await changeExistingOrder(order, mode, submittedPatch, changeReason, requests.current.get(key)); closeForm(); onChanged?.(); }
    catch (failure) { setError(failure.message || t.orderChangeFailed); }
    finally { setBusy(false); }
  };
  return <section className="space-y-3 rounded-xl border border-border bg-secondary/40 p-4">
    <p className="text-sm">{admin ? t.adminOrderChangeHint : allowed ? `${t.orderChangeWindow} ${seconds} ${t.seconds}` : t.orderChangeClosed}</p>
    {allowed && !mode && <div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground" onClick={() => setMode("edit")}>{t.editOrder}</button><button type="button" className="rounded-lg border px-4 py-2 text-destructive" onClick={() => setMode("cancel")}>{t.cancelOrder}</button></div>}
    {mode && <fieldset disabled={busy || !allowed} className="space-y-3">
      {mode === "edit" ? <>
        <p className="text-xs text-muted-foreground">{t.orderEditScope}</p>
        {editGroups(order).map((group) => <label key={group.key} className="flex items-center justify-between gap-3 text-sm"><span>{locale === "ar" ? group.nameAr : group.nameEn}</span><input aria-label={`${t.quantity}: ${locale === "ar" ? group.nameAr : group.nameEn}`} type="number" min="0" max="999" step="1" className="w-24 rounded border bg-background p-2" value={draft.counts[group.key]} onChange={(event) => setDraft({ ...draft, counts: { ...draft.counts, [group.key]: event.target.value } })} /></label>)}
        {order.items.map((item, index) => !item.rewardId && <label key={index} className="block text-sm">{t.itemNotes}: {locale === "ar" ? item.nameAr : item.nameEn}<input maxLength={500} className="mt-1 w-full rounded border bg-background p-2" value={draft.itemNotes[index]} onChange={(event) => setDraft({ ...draft, itemNotes: draft.itemNotes.map((note, i) => i === index ? event.target.value : note) })} /></label>)}
        <label className="block text-sm">{t.orderNotes}<textarea maxLength={500} className="mt-1 w-full rounded border bg-background p-2" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
        {order.fulfillmentType !== "pickup" && ["plateNumber", "carModel", "carColor"].map((field) => <label key={field} className="block text-sm">{t[field]}<input maxLength={field === "carModel" ? 160 : 100} className="mt-1 w-full rounded border bg-background p-2" value={draft[field]} onChange={(event) => setDraft({ ...draft, [field]: event.target.value })} /></label>)}
        {patch && <p className="font-semibold">{t.total}: {(order.items.reduce((sum, item, index) => sum + Math.round(item.price * 100) * patch.quantities[index], 0) / 100).toFixed(2)} {t.sar || "SAR"}</p>}
      </> : <p>{t.confirmCancelOrder}</p>}
      {reserved && mode === "cancel" && <fieldset className="space-y-2">
        <legend>{locale === "ar" ? "أكد عدم الدفع وعدم الاستلام وحدد حالة الهدية" : "Confirm unpaid and not collected, then select gift status"}</legend>
        <label className="block"><input type="radio" name="prepared" checked={prepared === true} onChange={() => setPrepared(true)} /> {locale === "ar" ? "جُهّزت · هدر" : "Prepared · wasted"}</label>
        <label className="block"><input type="radio" name="prepared" checked={prepared === false} onChange={() => setPrepared(false)} /> {locale === "ar" ? "لم تُجهز · تحرير الحجز" : "Not prepared · release"}</label>
      </fieldset>}
      {(noShowAvailable || noShow) && <button type="button" aria-pressed={noShow} className="rounded-lg border px-4 py-2 aria-pressed:border-primary aria-pressed:bg-primary/10" onClick={() => setNoShow(!noShow)}>{t.noShowPilot}</button>}
      {noShow && <p className="text-sm text-destructive">{noShowAvailable ? t.noShowPilotConfirm : t.noShowPilotUnavailable}</p>}
      {admin && !noShow && <label className="block text-sm">{t.orderChangeReason}<textarea required maxLength={500} className="mt-1 w-full rounded border bg-background p-2" value={reason} onChange={(event) => setReason(event.target.value)} /></label>}
      <div className="flex flex-wrap gap-2"><button type="button" disabled={!canSave} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50" onClick={save}>{busy ? t.loading : noShow ? t.confirmNoShowPilot : mode === "cancel" ? t.confirmCancelOrder : t.save}</button><button type="button" className="rounded-lg border px-4 py-2" onClick={closeForm}>{t.back || t.cancel}</button></div>
    </fieldset>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}
