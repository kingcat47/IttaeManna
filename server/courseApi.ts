import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { localCatalog, source, type Course, type CourseCatalog } from "../src/features/courses/catalog";

const endpoint = "https://api.odcloud.kr/api/15118652/v1/uddi:e5d74ab9-8201-45ad-8137-e43826f6fc2f";
const pageSize = 100;

type PortalRow = {
  강좌번호: number | string;
  종목: string;
  강좌명: string;
  수강월: string;
  시작종료시간: string;
  수강요일: string;
  수강대상: string;
  정원: number;
  수강료: number;
};

async function getPage(serviceKey: string, page: number) {
  const url = new URL(endpoint);
  url.searchParams.set("page", String(page));
  url.searchParams.set("perPage", String(pageSize));
  url.searchParams.set("cond[수강월::EQ]", source.monthDate);
  const response = await fetch(url, {
    headers: { Authorization: `Infuser ${serviceKey}`, Accept: "application/json" },
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error("강좌 API 오류");

  const data = await response.json() as { data: PortalRow[]; matchCount: number };
  if (!Array.isArray(data.data) || !Number.isSafeInteger(data.matchCount) || data.matchCount < data.data.length
    || data.data.some((row) => row.수강월 !== source.monthDate)) {
    throw new Error("강좌 API 조회 범위가 일치하지 않음");
  }
  return data;
}

function toCourse(row: PortalRow): Course {
  const period = row.시작종료시간?.trim();
  if (!row.강좌번호 || !row.종목 || !row.강좌명 || !period || !/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(period)
    || typeof row.수강요일 !== "string" || typeof row.수강대상 !== "string"
    || !Number.isFinite(row.정원) || !Number.isFinite(row.수강료)) {
    throw new Error("강좌 API 응답에 필수 항목이 없음");
  }
  return {
    id: String(row.강좌번호),
    category: row.종목.trim(),
    name: row.강좌명.trim(),
    time: period.slice(0, 5),
    period,
    days: row.수강요일.split(",").map((day) => day.trim()).join(","),
    audience: row.수강대상.trim(),
    capacity: row.정원,
    fee: row.수강료,
  };
}

async function loadPortalCatalog(serviceKey: string): Promise<CourseCatalog> {
  const first = await getPage(serviceKey, 1);
  const pageCount = Math.ceil(first.matchCount / pageSize);
  if (!pageCount) throw new Error("해당 월 강좌 없음");
  const rest = await Promise.all(Array.from({ length: pageCount - 1 }, (_, i) => getPage(serviceKey, i + 2)));
  const courses = [first, ...rest].flatMap((page) => page.data.map(toCourse));
  if (courses.length !== first.matchCount || new Set(courses.map((course) => course.id)).size !== courses.length) {
    throw new Error("강좌 API 조회 결과가 불완전함");
  }
  courses.sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id));
  return { courses, origin: "portal" };
}

export function createCourseCatalog(serviceKey?: string) {
  let catalogRequest: Promise<CourseCatalog> | undefined;

  return async () => {
    if (serviceKey && !catalogRequest) {
      catalogRequest = loadPortalCatalog(serviceKey).catch(() => {
        catalogRequest = undefined;
        return localCatalog;
      });
    }
    return catalogRequest ?? localCatalog;
  };
}

export function courseApi(getCatalog: () => Promise<CourseCatalog>): Plugin {
  async function handle(request: IncomingMessage, response: ServerResponse, next: () => void) {
    if (request.url?.split("?")[0] !== "/api/courses") return next();
    if (request.method !== "GET") {
      response.writeHead(405, { Allow: "GET" }).end();
      return;
    }
    const catalog = await getCatalog();
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    response.end(JSON.stringify(catalog));
  }

  return {
    name: "ittaemanna-course-api",
    configureServer(server) { server.middlewares.use(handle); },
    configurePreviewServer(server) { server.middlewares.use(handle); },
  };
}
