import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { isCatalogDate, makeCourseCatalog, source, type Course, type CourseCatalog } from "../src/features/courses/catalog";
import { normalizeCourse, type RawCourse } from "./normalizeCourse";

const endpoint = "https://api.odcloud.kr/api/15118652/v1/uddi:504fe1b0-4573-44bd-b462-b8ff92b2fc90";
const pageSize = 1000;
const parallelPages = 5;

type PortalPage = { data: RawCourse[]; totalCount: number; page: number; perPage: number; currentCount: number };
export type GetCourseCatalog = (referenceDate?: string) => Promise<CourseCatalog>;

async function getPage(serviceKey: string, page: number, perPage: number, signal: AbortSignal) {
  const url = new URL(endpoint);
  url.searchParams.set("page", String(page));
  url.searchParams.set("perPage", String(perPage));
  const response = await fetch(url, {
    headers: { Authorization: `Infuser ${serviceKey}`, Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error("강좌 API 오류");

  const result = await response.json() as PortalPage;
  if (!result || !Array.isArray(result.data) || result.page !== page
    || !Number.isSafeInteger(result.perPage) || result.perPage < 1 || result.perPage > perPage
    || !Number.isSafeInteger(result.totalCount) || result.totalCount < 1
    || result.currentCount !== result.data.length
    || result.data.length !== Math.min(result.perPage, result.totalCount - (page - 1) * result.perPage)) {
    throw new Error("강좌 API 페이지 정보 불일치");
  }
  return result;
}

async function loadPortalCourses(serviceKey: string) {
  // The public specification exposes pagination. Apply the validity rules locally.
  const signal = AbortSignal.timeout(15_000);
  const first = await getPage(serviceKey, 1, pageSize, signal);
  const pageCount = Math.ceil(first.totalCount / first.perPage);
  const rows = [...first.data];
  for (let page = 2; page <= pageCount; page += parallelPages) {
    const batch = await Promise.all(Array.from({ length: Math.min(parallelPages, pageCount - page + 1) },
      (_, index) => getPage(serviceKey, page + index, first.perPage, signal)));
    for (const result of batch) {
      if (result.totalCount !== first.totalCount || result.perPage !== first.perPage) {
        throw new Error("강좌 API 조회 중 페이지 범위가 바뀜");
      }
      rows.push(...result.data);
    }
  }

  const serials = rows.flatMap((row) => typeof row?.일련번호 === "number" || typeof row?.일련번호 === "string" ? [String(row.일련번호)] : []);
  if (rows.length !== first.totalCount || new Set(serials).size !== serials.length) {
    throw new Error("강좌 API 조회 누락 또는 일련번호 중복");
  }
  const courses = rows.flatMap((row) => {
    if (!row || typeof row !== "object") throw new Error("강좌 API 응답 형식 불일치");
    const result = normalizeCourse(row);
    return "course" in result ? [result.course] : [];
  });
  if (courses.length === 0) throw new Error("강좌 API에 유효한 레코드가 없음");
  return courses;
}

export function createCourseCatalog(serviceKey?: string): GetCourseCatalog {
  let portalRequest: Promise<Course[] | null> | undefined;
  let snapshotRequest: Promise<Course[]> | undefined;
  let retryAfter = 0;

  return async (referenceDate = source.defaultDate) => {
    if (serviceKey && !portalRequest && Date.now() >= retryAfter) {
      portalRequest = loadPortalCourses(serviceKey).catch(() => {
        portalRequest = undefined;
        retryAfter = Date.now() + 60_000;
        return null;
      });
    }
    const portal = await portalRequest;
    if (portal) return makeCourseCatalog(portal, referenceDate, "portal");

    snapshotRequest ??= readFile(resolve("public", source.snapshotPath), "utf8").then((text) => JSON.parse(text) as Course[])
      .catch((error) => {
        snapshotRequest = undefined;
        throw error;
      });
    return makeCourseCatalog(await snapshotRequest, referenceDate, "snapshot");
  };
}

export function courseApi(getCatalog: GetCourseCatalog): Plugin {
  async function handle(request: IncomingMessage, response: ServerResponse, next: () => void) {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== "/api/courses") return next();
    if (request.method !== "GET") {
      response.writeHead(405, { Allow: "GET" }).end();
      return;
    }
    const referenceDate = url.searchParams.get("date") ?? source.defaultDate;
    const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
    if (!isCatalogDate(referenceDate)) {
      response.writeHead(400, headers).end(JSON.stringify({ message: "조회 기준일을 확인해 주세요." }));
      return;
    }
    try {
      const catalog = await getCatalog(referenceDate);
      response.writeHead(200, headers).end(JSON.stringify(catalog));
    } catch {
      response.writeHead(503, headers).end(JSON.stringify({ message: "공개 강좌 자료를 불러오지 못했어요." }));
    }
  }

  return {
    name: "ittaemanna-course-api",
    configureServer(server) { server.middlewares.use(handle); },
    configurePreviewServer(server) { server.middlewares.use(handle); },
  };
}
