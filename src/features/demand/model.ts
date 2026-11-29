import { weekdays, type Course } from "../courses/catalog";
import { halfHourEnds, halfHourStarts, isClockTime } from "../courses/scheduleTime";

export const anyAudience = "상관없음";
const audienceLabels: Record<string, string> = {
  성인남여: "성인반",
  성인남여및청소년: "성인·청소년반",
  성인여성: "여성반",
  청소년: "청소년반",
  어린이: "어린이반",
  유아: "유아반",
};

export function wishAudienceLabel(audience?: string) {
  if (!audience) return "반 유형 미지정";
  return Object.hasOwn(audienceLabels, audience) ? audienceLabels[audience] : audience;
}

export interface Slot {
  category: string;
  days: string;
  time: string;
  audience?: string;
  endTime?: string;
}

export interface CountedSlot extends Slot {
  responses: number;
}

export interface CountedDaySlot {
  category: string;
  day: string;
  time: string;
  endTime: string;
  responses: number;
  audience?: string;
}

export interface Demand {
  counts: CountedSlot[];
  dailyCounts: CountedDaySlot[];
  own: Slot[];
  isMock?: boolean;
}

interface ScheduleRow extends CountedSlot {
  classes: number;
  capacity: number;
}

export function slotKey(slot: Slot) {
  return JSON.stringify([slot.category, slot.days, slot.time, slot.audience ?? null]);
}

export function wishWindowKey({ category, days, time, endTime }: Slot) {
  return JSON.stringify([category, days, time, endTime ?? null]);
}

export function wishPeriod(slot: Slot) {
  return slot.endTime ? `${slot.time}–${slot.endTime}` : slot.time;
}

export function categoryAudiences(courses: Course[], category: string) {
  return [...new Set(courses.filter((course) => course.category === category && course.audience)
    .map((course) => course.audience))];
}

export function hasValidWishPeriod(slot: Slot): slot is Slot & { endTime: string } {
  return typeof slot.endTime === "string"
    && halfHourStarts.includes(slot.time) && halfHourEnds.includes(slot.endTime)
    && slot.endTime > slot.time;
}

export function isSlot(value: unknown): value is Slot {
  if (!value || typeof value !== "object") return false;
  const { category, days, time, audience, endTime } = value as Partial<Slot>;
  if (typeof category !== "string" || !category || category.trim() !== category
    || typeof days !== "string" || !days
    || typeof time !== "string" || !isClockTime(time)
    || (audience !== undefined && (typeof audience !== "string" || audience.length > 100))
    || (endTime !== undefined && (typeof endTime !== "string" || !isClockTime(endTime)))) return false;

  const selected = days.split(",");
  return weekdays.filter((day) => selected.includes(day)).join(",") === days;
}

export function compareSchedule(category: string, counts: CountedSlot[], courses: Course[]) {
  const scheduled = new Map<string, ScheduleRow & { endTime: string }>();

  for (const { days, time, period, capacity } of courses.filter((course) => course.category === category)) {
    const endTime = period.split("-")[1];
    if (!endTime || !isClockTime(endTime) || endTime <= time) continue;
    const key = wishWindowKey({ category, days, time, endTime });
    const row = scheduled.get(key) ?? { category, days, time, endTime, classes: 0, capacity: 0, responses: 0 };
    row.classes++;
    row.capacity += capacity;
    scheduled.set(key, row);
  }

  const covered = new Set<ScheduleRow>();
  const wishes = counts.filter((slot) => slot.category === category).map((slot): ScheduleRow => {
    const row = { ...slot, classes: 0, capacity: 0 };
    const endTime = slot.endTime;
    if (!endTime) return row;
    for (const course of scheduled.values()) {
      if (course.days !== slot.days || course.time < slot.time || course.endTime > endTime) continue;
      row.classes += course.classes;
      row.capacity += course.capacity;
      covered.add(course);
    }
    return row;
  });

  const unmatched = [...scheduled.values()].filter((course) => !covered.has(course));
  return [...wishes, ...unmatched].sort((a, b) =>
    b.responses - a.responses || a.time.localeCompare(b.time) || a.days.localeCompare(b.days, "ko")
      || (a.endTime ?? "").localeCompare(b.endTime ?? ""),
  );
}
