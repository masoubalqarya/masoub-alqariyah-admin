"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ShiftTemplateDialog from "@/components/attendance/ShiftTemplateDialog";
import { saveAttendanceSettings } from "@/hooks/useAttendanceConfig";
import { useI18n } from "@/lib/i18n";

export default function AttendanceSettings({ shifts, settings }) {
  const { t, locale } = useI18n();
  const [editingShift, setEditingShift] = useState(null);
  const [policy, setPolicy] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setPolicy(settings), [settings]);

  const savePolicy = async () => {
    if (!Number.isInteger(Number(policy.monthlyLateThresholdMinutes)) ||
      Number(policy.monthlyLateThresholdMinutes) < 1 ||
      !policy.prayerLocation.city.trim() || !policy.prayerLocation.country.trim() ||
      !Number.isInteger(Number(policy.prayerCalculationMethod))) {
      setError(t.invalidAttendancePolicy);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await saveAttendanceSettings(policy);
    } catch (saveError) {
      console.error("Attendance policy save failed:", saveError);
      setError(t.attendanceSaveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{t.shiftTemplates}</CardTitle>
          <Button onClick={() => setEditingShift({})}><Plus className="w-4 h-4 me-2" />{t.addShift}</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {shifts.length === 0 && <p className="text-muted-foreground">{t.noShiftTemplates}</p>}
          {shifts.map((shift) => (
            <div key={shift.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{locale === "ar" ? shift.nameAr : shift.nameEn}</p>
                <p className="text-sm text-muted-foreground">
                  {t.starts}: {shift.startType === "fixed" ? shift.startTime : `${t[shift.startPrayer?.toLowerCase()]} + ${shift.startOffsetMinutes} ${t.minutes}`}
                  {" · "}{t.gracePeriod}: {shift.graceMinutes} {t.minutes}
                  {" · "}{t.ends}: {shift.endTime} {shift.endNextDay ? `(${t.nextDay})` : ""}
                </p>
                <p className="text-xs text-muted-foreground">{shift.active ? t.active : t.inactive}</p>
              </div>
              <Button variant="outline" size="icon" onClick={() => setEditingShift(shift)} title={t.editShift} aria-label={`${t.editShift} ? ${locale === "ar" ? shift.nameAr : shift.nameEn}`}>
                <Pencil className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t.attendancePolicy}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Label>{t.monthlyLateThreshold}</Label>
              <Input type="number" min="1" value={policy.monthlyLateThresholdMinutes}
                onChange={(event) => setPolicy({ ...policy, monthlyLateThresholdMinutes: event.target.value })} />
            </div>
            <div>
              <Label>{t.prayerCity}</Label>
              <Input value={policy.prayerLocation.city} onChange={(event) => setPolicy({
                ...policy, prayerLocation: { ...policy.prayerLocation, city: event.target.value },
              })} />
            </div>
            <div>
              <Label>{t.prayerCountry}</Label>
              <Input value={policy.prayerLocation.country} onChange={(event) => setPolicy({
                ...policy, prayerLocation: { ...policy.prayerLocation, country: event.target.value },
              })} />
            </div>
            <div>
              <Label>{t.prayerMethod}</Label>
              <Input type="number" min="0" max="23" value={policy.prayerCalculationMethod}
                onChange={(event) => setPolicy({ ...policy, prayerCalculationMethod: event.target.value })} />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{t.deductionPolicyExplanation}</p>
          <Button onClick={savePolicy} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 me-2 animate-spin" />}{t.save}
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
      {editingShift && (
        <ShiftTemplateDialog
          shift={editingShift.id ? editingShift : null}
          onClose={() => setEditingShift(null)}
        />
      )}
    </div>
  );
}
