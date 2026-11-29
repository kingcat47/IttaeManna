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
  const slots = new Map<string, ScheduleRow>();

  for (const { days, time, capacity } of courses.filter((course) => course.category === category)) {
    const key = slotKey({ category, days, time });
    const row = slots.get(key) ?? { category, days, time, classes: 0, capacity: 0, responses: 0 };
    row.classes++;
    row.capacity += capacity;
    slots.set(key, row);
  }

  for (const slot of counts.filter((item) => item.category === category)) {
    const key = slotKey(slot);
    slots.set(key, { classes: 0, capacity: 0, ...slots.get(key), ...slot });
  }

  return Array.from(slots.values()).sort((a, b) =>
    b.responses - a.responses || a.time.localeCompare(b.time) || a.days.localeCompare(b.days, "ko"),
  );
}
