import { isCatalogDate, weekdays, type Course } from "../src/features/courses/catalog.ts";
import { isClockTime } from "../src/features/courses/scheduleTime.ts";

export const courseColumns = ["일련번호", "강좌번호", "시작월일", "종목", "강좌명", "시작종료시간", "정원", "요일", "강습반", "금액", "시작일", "종료일"] as const;
export type RawCourse = Partial<Record<(typeof courseColumns)[number], unknown>>;

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readInteger(value: unknown) {
  const result = typeof value === "number" ? value : /^\d+$/.test(readText(value)) ? Number(value) : NaN;
  return Number.isSafeInteger(result) && result >= 0 ? result : null;
}

export function normalizeCourse(row: RawCourse): { course: Course } | { reason: string } {
  const name = readText(row.강좌명);
  if (/폐\s*강/u.test(name)) return { reason: "폐강 표시" };
  if (/^[★☆◆◇■□*=-]{2,}.*(?:구분|제목).*[★☆◆◇■□*=-]{2,}$/u.test(name)) return { reason: "구분용 제목" };

  const serial = readInteger(row.일련번호);
  const id = readInteger(row.강좌번호);
  if (!serial || !id) return { reason: "일련번호 또는 강좌번호 누락·오류" };
  const category = readText(row.종목);
  if (!category || !name) return { reason: !category ? "종목 누락" : "강좌명 누락" };

  const startMonth = readText(row.시작월일);
  const startDate = readText(row.시작일);
  const endDate = readText(row.종료일);
  if (![startMonth, startDate, endDate].every(isCatalogDate) || startDate > endDate) return { reason: "날짜 누락·오류" };

  const period = readText(row.시작종료시간);
  const [time, endTime, extra] = period.split("-");
  if (!endTime || extra !== undefined || !isClockTime(time) || !isClockTime(endTime) || time >= endTime) {
    return { reason: "강습시간 누락·오류" };
  }
  const sourceDays = readText(row.요일);
  const dayValues = sourceDays.split(",").map((day) => day.trim().replace(/\(자\)$/u, ""));
  if (!dayValues.every((day) => weekdays.includes(day))) return { reason: "요일 누락·오류" };
  const days = weekdays.filter((day) => dayValues.includes(day)).join(",");

  const capacity = readInteger(row.정원);
  if (capacity === null) return { reason: "정원 누락·오류" };
  const fee = readInteger(row.금액);
  const audience = readText(row.강습반);
  let kind: Course["kind"] = "regular";
  if (category === "방학특강" || /방학\s*특강/u.test(name)) kind = "vacation";
  else if (category === "특별강습" || /특별\s*강습/u.test(name)) kind = "special";
  else if (/학교\s*단체/u.test(name)) kind = "group";

  return {
    course: {
      serial, id: String(id), category, name, startMonth, startDate, endDate, time, period, days,
      ...(sourceDays !== days && { sourceDays }), audience, capacity, fee, kind,
    },
  };
}
