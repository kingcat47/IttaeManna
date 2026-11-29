import snapshot from "./bundangMay2026.json";

export const source = {
  center: "분당올림픽스포츠센터",
  month: "2026년 5월",
  monthDate: "2026-05-01",
  url: "https://www.data.go.kr/data/15118652/fileData.do",
  officialSchedule: "https://www.ksponco.or.kr/sports/menu.es?mid=b10203000000",
  enrollment: "https://www.ksponco.or.kr/spm/index.do",
  registrationStatus: "https://www.ksponco.or.kr/spm/reservationStatus/waitList.do?scId=3",
};

export const courses = snapshot;
export type Course = (typeof courses)[number];
export type CourseCatalog = { courses: Course[]; origin: "portal" | "snapshot" };
export const localCatalog: CourseCatalog = { courses, origin: "snapshot" };
export const weekdays = ["월", "화", "수", "목", "금", "토", "일"];

export function formatDays(days: string) {
  if (days === "월,화,수,목,금") return "월~금";
  if (days === "월,화,수,목,금,토,일") return "월~일";
  return days.replaceAll(",", "·");
}
