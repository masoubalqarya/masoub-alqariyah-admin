"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { saveShiftTemplate } from "@/hooks/useAttendanceConfig";
import { useI18n } from "@/lib/i18n";

const newShift = {
  nameEn: "", nameAr: "", startPrayer: "Fajr", startType: "fixed", startTime: "06:00",
  startOffsetMinutes: 20, endTime: "12:00", endNextDay: false,
  graceMinutes: 10, active: true,
};

export default function ShiftTemplateDialog({ shift, onClose }) {
  const { t, locale } = useI18n();
  const [shiftForm, setShiftForm] = useState(() => shift
    ? { ...newShift, ...shift, startType: shift.startType || "prayer" }
    : { ...newShift });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const saveShift = async () => {
    if ((shiftForm.startType === "fixed" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(shiftForm.startTime)) || !shiftForm.nameEn.trim() || !shiftForm.nameAr.trim() ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(shiftForm.endTime) ||
      (shiftForm.startType !== "fixed" && (!Number.isInteger(Number(shiftForm.startOffsetMinutes)) || Math.abs(Number(shiftForm.startOffsetMinutes)) > 1440)) ||
      (shiftForm.startType === "fixed" && !shiftForm.endNextDay && shiftForm.endTime <= shiftForm.startTime) ||
      !Number.isInteger(Number(shiftForm.graceMinutes)) ||
      Number(shiftForm.graceMinutes) < 0 || Number(shiftForm.graceMinutes) > 1440) {
      setError(t.invalidShiftConfiguration);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await saveShiftTemplate(shift?.id || null, shiftForm);
      onClose();
    } catch (saveError) {
      console.error("Shift save failed:", saveError);
      setError(t.attendanceSaveError);
    } finally {
      setSaving(false);
    }
  };

  return (
      <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{shift?.id ? `${t.editShift} ? ${locale === "ar" ? shift.nameAr : shift.nameEn}` : t.addShift}</DialogTitle>
            <DialogDescription>{t.shiftScheduleHelp}</DialogDescription>
          </DialogHeader>
          <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
            <div><Label>{t.shiftNameEn}</Label><Input value={shiftForm.nameEn}
              onChange={(event) => setShiftForm({ ...shiftForm, nameEn: event.target.value })} /></div>
            <div><Label>{t.shiftNameAr}</Label><Input value={shiftForm.nameAr}
              onChange={(event) => setShiftForm({ ...shiftForm, nameAr: event.target.value })} /></div>
            <div>
              <Label>{t.shiftStartMode}</Label>
              <Select value={shiftForm.startType} onValueChange={(startType) => setShiftForm({ ...shiftForm, startType })}>
                <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="fixed">{t.manualStart}</SelectItem><SelectItem value="prayer">{t.prayerStart}</SelectItem></SelectContent>
              </Select>
            </div>
            {shiftForm.startType === "fixed" && <div><Label htmlFor="shift-startTime">{t.manualStartTime}</Label><Input id="shift-startTime" type="time" dir="ltr" value={shiftForm.startTime} onChange={(event) => setShiftForm({ ...shiftForm, startTime: event.target.value })} /></div>}
            <div>
              <Label>{shiftForm.startType === "fixed" ? t.referencePrayer : t.startPrayer}</Label>
              <Select value={shiftForm.startPrayer}
                onValueChange={(value) => setShiftForm({ ...shiftForm, startPrayer: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Fajr">{t.fajr}</SelectItem>
                  <SelectItem value="Maghrib">{t.maghrib}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {shiftForm.startType !== "fixed" && <div><Label htmlFor="shift-startOffsetMinutes">{t.minutesAfterPrayer}</Label><Input id="shift-startOffsetMinutes" type="number" value={shiftForm.startOffsetMinutes}
              onChange={(event) => setShiftForm({ ...shiftForm, startOffsetMinutes: event.target.value })} /></div>}
            <div><Label htmlFor="shift-endTime">{t.endTime}</Label><Input id="shift-endTime" type="time" dir="ltr" value={shiftForm.endTime}
              onChange={(event) => setShiftForm({ ...shiftForm, endTime: event.target.value })} /></div>
            <div><Label>{t.gracePeriodMinutes}</Label><Input type="number" min="0" value={shiftForm.graceMinutes}
              onChange={(event) => setShiftForm({ ...shiftForm, graceMinutes: event.target.value })} /></div>
            <div className="flex items-center gap-3"><Switch checked={shiftForm.endNextDay}
              onCheckedChange={(value) => setShiftForm({ ...shiftForm, endNextDay: value })} />
              <Label>{t.endNextDay}</Label></div>
            <div className="flex items-center gap-3"><Switch checked={shiftForm.active}
              onCheckedChange={(value) => setShiftForm({ ...shiftForm, active: value })} />
              <Label>{t.active}</Label></div>
          </fieldset>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={saving}>{t.cancel}</Button>
            <Button onClick={saveShift} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 me-2 animate-spin" />}{t.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
