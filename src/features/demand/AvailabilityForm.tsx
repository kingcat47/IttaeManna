import { ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { Button, Checkbox, Select, Typo } from "@/components/ui";
import { weekdays } from "../courses/catalog";
import { halfHourEnds, halfHourStarts } from "../courses/scheduleTime";
import { anyAudience, hasValidWishPeriod, isSlot, wishAudienceLabel, type Slot } from "./model";
import s from "./AvailabilityForm.module.scss";

interface AvailabilityFormProps {
  draft: Slot;
  audiences: string[];
  ready: boolean;
  pending: boolean;
  signedIn: boolean;
  error?: string;
  onDraftChange: (draft: Slot) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export default function AvailabilityForm({
  draft, audiences, ready, pending, signedIn, error, onDraftChange, onClose, onSubmit,
}: AvailabilityFormProps) {
  const [attempted, setAttempted] = useState(false);
  const days = draft.days.split(",").filter(Boolean);
  const start = halfHourStarts.includes(draft.time) ? draft.time : "";
  const ends = start ? halfHourEnds.filter((end) => end > start) : [];
  const end = draft.endTime && ends.includes(draft.endTime) ? draft.endTime : "";
  const valid = isSlot(draft) && hasValidWishPeriod(draft);
  const missingDays = attempted && days.length === 0;
  const missingStart = attempted && !start;
  const missingEnd = attempted && Boolean(start) && !end;

  function toggleDay(day: string, checked: boolean) {
    const selected = checked ? [...days, day] : days.filter((item) => item !== day);
    onDraftChange({ ...draft, days: weekdays.filter((item) => selected.includes(item)).join(",") });
  }

  return (
    <div className={s.panel}>
      <header className={s.heading}>
        <Typo as="h3" id="availability-title" variant="headline" tabIndex={-1}>희망 시간 남기기</Typo>
        <Button type="button" variant="secondary" className={s.close} onClick={onClose} disabled={pending}
          aria-label="닫기"><X size={20} aria-hidden="true" /></Button>
      </header>
      <form className={s.form} noValidate onSubmit={(event) => {
        event.preventDefault();
        if (!ready || pending) return;
        if (valid) {
          onSubmit();
          return;
        }
        setAttempted(true);
        const selector = !days.length ? "#availability-days input" : !start ? "#availability-time" : "#availability-end";
        event.currentTarget.querySelector<HTMLElement>(selector)?.focus();
      }}>
        <fieldset id="availability-days" disabled={pending} className={s.group}
          aria-describedby={missingDays ? "availability-days-error" : undefined}>
          <legend>참여 가능한 요일</legend>
          <div className={s.weekdays}>
            {weekdays.map((day) => (
              <Checkbox key={day} appearance="tile" label={day} aria-label={day + "요일"} checked={days.includes(day)}
                onCheckedChange={(checked) => toggleDay(day, checked)} />
            ))}
          </div>
          {missingDays && <p id="availability-days-error" className={s.error} role="alert">요일을 하나 이상 골라 주세요.</p>}
        </fieldset>
        <fieldset disabled={pending} className={s.group}>
          <legend>참여 가능한 시간</legend>
          <div className={s.clockFields}>
            <div className={s.field}>
              <label htmlFor="availability-time">시작 시간</label>
              <div className={s.selectField}>
                <Select id="availability-time" required value={start} aria-invalid={missingStart || undefined}
                  aria-describedby={missingStart ? "availability-start-error" : undefined} onChange={(event) => {
                    const changed = { ...draft, time: event.target.value };
                    onDraftChange(hasValidWishPeriod(changed) ? changed : { ...changed, endTime: undefined });
                  }}>
                  <option value="" disabled>시간 선택</option>
                  {halfHourStarts.map((time) => <option key={time} value={time}>{time}</option>)}
                </Select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
              {missingStart && <p id="availability-start-error" className={s.error} role="alert">시작 시간을 골라 주세요.</p>}
            </div>
            <div className={s.field}>
              <label htmlFor="availability-end">종료 시간</label>
              <div className={s.selectField}>
                <Select id="availability-end" required value={end} disabled={!start} aria-invalid={missingEnd || undefined}
                  aria-describedby={missingEnd ? "availability-end-error" : undefined}
                  onChange={(event) => onDraftChange({ ...draft, endTime: event.target.value })}>
                  <option value="" disabled>{start ? "시간 선택" : "시작 시간 먼저"}</option>
                  {ends.map((time) => <option key={time} value={time}>{time}</option>)}
                </Select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
              {missingEnd && <p id="availability-end-error" className={s.error} role="alert">종료 시간을 골라 주세요.</p>}
            </div>
          </div>
        </fieldset>
        <div className={s.field}>
          <label htmlFor="availability-audience" className={s.audienceLabel}>희망 반 유형 <span>선택</span></label>
          <div className={s.selectField}>
            <Select id="availability-audience" value={draft.audience ?? anyAudience} disabled={pending}
              onChange={(event) => onDraftChange({ ...draft, audience: event.target.value })}>
              <option value={anyAudience}>{anyAudience}</option>
              {audiences.map((audience) => <option key={audience} value={audience}>{wishAudienceLabel(audience)}</option>)}
            </Select>
            <ChevronDown size={16} aria-hidden="true" />
          </div>
        </div>
        <div className={s.footer}>
          {error && <p className={s.error} role="alert">{error}</p>}
          <Button type="submit" fullWidth pending={pending} disabled={!ready}>
            {signedIn ? "희망 시간 제출" : "구글 로그인으로 계속"}
          </Button>
        </div>
      </form>
    </div>
  );
}
