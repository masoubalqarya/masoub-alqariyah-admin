"use client";

import { useRef, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import app from "@/lib/firebase";
import { Button } from "@/components/ui/button";

export default function SendOfferPromotion({ offer, locale }) {
  const ar = locale === "ar";
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  async function send() {
    if (sending.current || !window.confirm(ar ? "إرسال هذا العرض للمشتركين في إشعارات العروض؟" : "Send this offer to customers who opted into promotions?")) return;
    sending.current = true;
    setBusy(true);
    setResult("");
    try {
      const call = httpsCallable(getFunctions(app, "europe-west1"), "sendOfferPromotion", { timeout: 550000 });
      const { data } = await call({ offerId: offer.id });
      setResult(ar ? `قبلت خدمة الإشعارات ${data.accepted}، تعذّر ${data.failed}` :
        `Accepted by push service: ${data.accepted}. Failed: ${data.failed}.`);
    } catch {
      setResult(ar ? "تعذّر تأكيد الإرسال. ربما أُرسل العرض لبعض الأجهزة." : "Send not confirmed. Some devices may already have been notified.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return <div>
    <Button variant="outline" disabled={busy} onClick={send}>
      {busy ? (ar ? "جارٍ الإرسال…" : "Sending…") : (ar ? "إرسال إشعار بالعرض" : "Send promotion")}
    </Button>
    <p role="status" className="text-sm text-muted-foreground">{result}</p>
  </div>;
}
