import { formatTime, isClockTime, minutesPerHour, scheduleEnd, scheduleStart, timeToMinutes } from "../courses/scheduleTime";
import { wishWindowKey, type CountedDaySlot, type CountedSlot, type Demand, type Slot } from "./model";

/** Account ID → that account's submitted wishes. */
export type Responses = Record<string, Slot[]>;
type DayGroup = Pick<CountedDaySlot, "category" | "day" | "audience"> & {
  events: { minute: number; account: number; change: 1 | -1 }[];
};

function countDayPeriods({ category, day, audience, events }: DayGroup): CountedDaySlot[] {
  const intervals: CountedDaySlot[] = [];
  const active = new Map<number, number>();
  events.sort((a, b) => a.minute - b.minute);
  let start = events[0].minute;

  for (const { minute, account, change } of events) {
    if (minute > start) {
      if (active.size > 0) {
        const time = formatTime(start);
        const endTime = formatTime(minute);
        const last = intervals.at(-1);
        if (last?.endTime === time && last.responses === active.size) last.endTime = endTime;
        else intervals.push({ category, day, audience, time, endTime, responses: active.size });
      }
      start = minute;
    }
    const overlapCount = (active.get(account) ?? 0) + change;
    if (overlapCount === 0) active.delete(account);
    else active.set(account, overlapCount);
  }

  return intervals;
}

export function summarize(data: Responses, accountId?: string): Demand {
  const counts = new Map<string, CountedSlot>();
  const dayGroups = new Map<string, DayGroup>();
  const accounts = Object.values(data);
  for (const [account, slots] of accounts.entries()) {
    const accountSlots = new Set<string>();
    for (const slot of slots) {
      const { category, days, time, endTime } = slot;
      const window = { category, days, time, endTime };
      const key = wishWindowKey(window);
      if (!accountSlots.has(key)) {
        accountSlots.add(key);
        const count = counts.get(key) ?? { ...window, responses: 0 };
        count.responses++;
        counts.set(key, count);
      }

      if (!isClockTime(time)) continue;
      const start = Math.max(scheduleStart, timeToMinutes(time));
      const end = Math.min(scheduleEnd, endTime && isClockTime(endTime) ? timeToMinutes(endTime) : start + minutesPerHour / 2);
      if (end <= start) continue;

      for (const day of days.split(",")) {
        for (const audience of [undefined, slot.audience ?? ""]) {
          const dayKey = JSON.stringify([category, day, audience ?? null]);
          const group: DayGroup = dayGroups.get(dayKey) ?? { category, day, audience, events: [] };
          group.events.push({ minute: start, account, change: 1 }, { minute: end, account, change: -1 });
          dayGroups.set(dayKey, group);
        }
      }
    }
  }
  return {
    counts: [...counts.values()],
    dailyCounts: [...dayGroups.values()].flatMap(countDayPeriods),
    own: accountId ? data[accountId] ?? [] : [],
  };
}
