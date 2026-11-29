import { source, weekdays, type Course } from "../courses/catalog";
import { formatTime, isClockTime, timeToMinutes } from "../courses/scheduleTime";
import { anyAudience, wishAudienceLabel, type CountedDaySlot } from "./model";

export type OperatorRow = {
  category: string;
  day: string;
  start: number;
  end: number;
  responses: number;
  classes: number;
  capacity: number;
};

type Period = { start: number; end: number };

function period(startTime: string, endTime: string): Period | undefined {
  if (!isClockTime(startTime) || !isClockTime(endTime) || startTime >= endTime) return;
  return { start: timeToMinutes(startTime), end: timeToMinutes(endTime) };
}

function compareDay(
  category: string,
  day: string,
  courses: (Period & { capacity: number })[],
  wishes: (Period & { responses: number })[],
): OperatorRow[] {
  const boundaries = [...new Set([...courses, ...wishes].flatMap(({ start, end }) => [start, end]))]
    .sort((a, b) => a - b);

  return boundaries.slice(0, -1).flatMap((start, index) => {
    const end = boundaries[index + 1];
    const activeCourses = courses.filter((course) => course.start < end && start < course.end);
    const responses = wishes.find((wish) => wish.start < end && start < wish.end)?.responses ?? 0;
    if (activeCourses.length === 0 && responses === 0) return [];
    return [{
      category, day, start, end, responses,
      classes: activeCourses.length,
      capacity: activeCourses.reduce((total, course) => total + course.capacity, 0),
    }];
  });
}

export function buildOperatorReport(courses: Course[], counts: CountedDaySlot[], audience?: string) {
  const regular = courses.filter((course) => course.kind === "regular");
  const categories = [...new Set(regular.map((course) => course.category))];
  const eligibleCourses = audience === undefined || audience === anyAudience || audience === ""
    ? regular : regular.filter((course) => course.audience === audience);
  const coursePeriods = eligibleCourses.flatMap((course) => {
    const [start, end] = course.period.split("-");
    const hours = period(start, end ?? "");
    return hours ? [{ ...hours, category: course.category, days: course.days.split(","), capacity: course.capacity }] : [];
  });
  const wishes = counts.filter((count) => count.audience === audience && count.responses > 0)
    .flatMap((count) => {
      const hours = period(count.time, count.endTime);
      return hours ? [{ ...hours, category: count.category, day: count.day, responses: count.responses }] : [];
    });

  const rowsByCategory = categories.map((category) => {
    const scheduled = coursePeriods.filter((course) => course.category === category);
    const requested = wishes.filter((wish) => wish.category === category);
    const rows = weekdays.flatMap((day) => compareDay(category, day,
      scheduled.filter((course) => course.days.includes(day)),
      requested.filter((wish) => wish.day === day),
    ));
    return { category, rows, peak: Math.max(0, ...requested.map((wish) => wish.responses)), classes: scheduled.length };
  }).sort((a, b) => b.peak - a.peak || a.category.localeCompare(b.category, "ko"));

  return {
    summaries: rowsByCategory.map(({ category, peak, classes, rows }) => ({
      category, peak, classes,
      unserved: rows.filter((row) => row.responses > 0 && row.classes === 0).length,
    })),
    rows: rowsByCategory.flatMap(({ rows }) => rows).sort((a, b) => b.responses - a.responses
      || a.classes - b.classes || a.category.localeCompare(b.category, "ko")
      || weekdays.indexOf(a.day) - weekdays.indexOf(b.day) || a.start - b.start),
  };
}

function csvCell(value: string | number) {
  if (typeof value === "number") return String(value);
  const text = /^[\t\r\n]|^\s*[=+@-]/.test(value) ? "'" + value : value;
  return `"${text.replaceAll('"', '""')}"`;
}

export function operatorCsv(rows: OperatorRow[], audience: string | undefined, isMock: boolean, referenceDate: string, publishedDate: string) {
  const audienceLabel = audience === undefined ? "전체 반 유형" : wishAudienceLabel(audience);
  const header = ["센터", "조회 기준일", "공공데이터 공개일", "응답 구분", "종목", "반 유형", "요일", "시작 시간", "종료 시간", "희망 인원", "정규 강좌 수", "정규 강좌 정원 합계"];
  const values = rows.map((row) => [
    source.center, referenceDate, publishedDate, isMock ? "시연용 가상 응답" : "실제 응답",
    row.category, audienceLabel, row.day + "요일", formatTime(row.start), formatTime(row.end),
    row.responses, row.classes, row.capacity,
  ]);
  return [header, ...values].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
