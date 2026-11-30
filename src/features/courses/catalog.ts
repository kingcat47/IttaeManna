/** Today's date in Korea (YYYY-MM-DD); the catalog always shows courses running today. */
export function todayDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const source = {
  center: "분당올림픽스포츠센터",
  publishedDate: "2026-11-23",
  snapshotPath: "data/bundang-20261123.json",
  url: "https://www.data.go.kr/data/15118652/fileData.do",
  officialSchedule: "https://www.ksponco.or.kr/sports/menu.es?mid=b10203000000",
  enrollment: "https://www.ksponco.or.kr/spm/index.do",
  registrationStatus: "https://www.ksponco.or.kr/spm/reservationStatus/waitList.do?scId=3",
  contact: "https://www.ksponco.or.kr/sports/menu.es?mid=b10503000000",
};

export const ongoingEndDate = "9999-12-31";
export const courseKinds = { regular: "정규 강좌", special: "특별강습", vacation: "방학특강", group: "학교단체" } as const;
export const weekdays = ["월", "화", "수", "목", "금", "토", "일"];

export type Course = {
  serial: number;
  id: string;
  category: string;
  name: string;
  startMonth: string;
  startDate: string;
  endDate: string;
  time: string;
  period: string;
  days: string;
  sourceDays?: string;
  audience: string;
  capacity: number;
  fee: number | null;
  kind: keyof typeof courseKinds;
};

export type CourseCatalog = {
  courses: Course[];
  origin: "portal" | "snapshot";
  referenceDate: string;
  publishedDate: string;
};

export function isCatalogDate(value: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isCourseValidOn(course: Pick<Course, "startDate" | "endDate">, date: string) {
  return course.startDate <= date && date <= course.endDate;
}

export function selectDatedCourses(courses: Course[], referenceDate: string) {
  const selected = new Map<string, Course>();
  const duplicates: Course[] = [];
  for (const course of courses) {
    if (!isCourseValidOn(course, referenceDate)) continue;
    const previous = selected.get(course.id);
    if (!previous) {
      selected.set(course.id, course);
    } else {
      const order = course.startDate.localeCompare(previous.startDate)
        || course.startMonth.localeCompare(previous.startMonth) || course.serial - previous.serial;
      if (order > 0) selected.set(course.id, course);
      duplicates.push(order > 0 ? previous : course);
    }
  }
  return {
    courses: [...selected.values()].sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id)),
    duplicates,
  };
}

export function makeCourseCatalog(courses: Course[], referenceDate: string, origin: CourseCatalog["origin"]): CourseCatalog {
  return { courses: selectDatedCourses(courses, referenceDate).courses, origin, referenceDate, publishedDate: source.publishedDate };
}

export function formatDays(days: string) {
  if (days === "월,화,수,목,금") return "월~금";
  if (days === "월,화,수,목,금,토,일") return "월~일";
  return days.replaceAll(",", "·");
}
