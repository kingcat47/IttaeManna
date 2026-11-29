import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
import type { Plugin } from "vite";
import { isCatalogDate, source } from "../src/features/courses/catalog";
import type { GetCourseCatalog } from "./courseApi";
import { formatTime, isClockTime, minutesPerHour, scheduleEnd, scheduleStart, timeToMinutes } from "../src/features/courses/scheduleTime";
import {
  anyAudience, categoryAudiences, hasValidWishPeriod, isSlot, slotKey, wishWindowKey,
  type CountedDaySlot, type CountedSlot, type Demand, type Slot,
} from "../src/features/demand/model";
import { mockDemandAccounts } from "./mocks/demand";

type Responses = Record<string, Slot[]>;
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

export function demandApi(
  projectId: string | undefined,
  getCatalog: GetCourseCatalog,
  useMockDemand = false,
): Plugin {
  const folder = useMockDemand
    ? join(process.cwd(), ".bansanghoe", "mock")
    : process.env.BANSANGHOE_DATA_DIR || join(process.cwd(), ".bansanghoe");
  const file = join(folder, "demand-accounts.json");
  const mockAccounts = useMockDemand ? mockDemandAccounts() : {};
  const name = "bansanghoe:" + projectId;
  const auth = projectId
    ? getAuth(getApps().find((app) => app.name === name) ?? initializeApp({ projectId }, name))
    : null;

  function read(): Responses {
    try {
      return JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw error;
    }
  }

  function write(data: Responses) {
    mkdirSync(folder, { recursive: true });
    const temp = file + ".tmp";
    writeFileSync(temp, JSON.stringify(data), { encoding: "utf8" });
    renameSync(temp, file);
  }

  async function readBody(request: IncomingMessage): Promise<unknown> {
    let body = "";
    request.setEncoding("utf8");
    for await (const chunk of request) {
      body += String(chunk);
      if (body.length > 4096) throw new SyntaxError("Request too large");
    }
    return JSON.parse(body);
  }

  function send(response: ServerResponse, status: number, body: unknown) {
    response.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(JSON.stringify(body));
  }

  function summarize(data: Responses, accountId?: string): Demand {
    const counts = new Map<string, CountedSlot>();
    const dayGroups = new Map<string, DayGroup>();
    const accounts = [...Object.values(data), ...Object.values(mockAccounts)];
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
      ...(useMockDemand && { isMock: true }),
    };
  }

  async function handle(request: IncomingMessage, response: ServerResponse, next: () => void) {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== "/api/demand") return next();

    const method = request.method;
    if (method !== "GET" && method !== "PUT" && method !== "DELETE") {
      return send(response, 405, { message: "지원하지 않는 요청이에요." });
    }

    try {
      const authorization = request.headers.authorization;
      if (method === "GET" && !authorization) return send(response, 200, summarize(read()));

      const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
      if (!token) return send(response, 401, { message: "구글로 로그인해 주세요." });
      if (!auth) return send(response, 503, { message: "구글 로그인 설정이 필요해요." });

      const identity = await auth.verifyIdToken(token).catch(() => null);
      if (!identity || identity.firebase?.sign_in_provider !== "google.com") {
        return send(response, 401, { message: "구글로 다시 로그인해 주세요." });
      }

      const accountId = `${projectId}:${identity.uid}`;
      if (method === "GET") return send(response, 200, summarize(read(), accountId));

      const input: unknown = await readBody(request).catch(() => null);
      if (!isSlot(input)) return send(response, 400, { message: "종목, 요일, 시간을 확인해 주세요." });
      const { category, days, time, audience } = input;
      const slot: Slot = { category, days, time, audience };
      if (method === "PUT") {
        if (!hasValidWishPeriod(input)) {
          return send(response, 400, { message: "06:00~22:00 사이에서 시작과 종료 시간을 30분 단위로 골라 주세요." });
        }
        const referenceDate = url.searchParams.get("date") ?? source.defaultDate;
        if (!isCatalogDate(referenceDate)) return send(response, 400, { message: "조회 기준일을 확인해 주세요." });
        const { courses } = await getCatalog(referenceDate);
        if (!courses.some((course) => course.category === category)) {
          return send(response, 400, { message: "현재 종목 목록에서 선택해 주세요." });
        }
        if (audience !== undefined && audience !== anyAudience && !categoryAudiences(courses, category).includes(audience)) {
          return send(response, 400, { message: "이 종목의 반 유형을 선택해 주세요." });
        }
        slot.endTime = input.endTime;
      }
      const data = read();
      const key = slotKey(slot);
      const slots = (data[accountId] ?? []).filter((item) => slotKey(item) !== key);
      if (method === "PUT") slots.push(slot);
      if (slots.length) data[accountId] = slots;
      else delete data[accountId];
      write(data);
      return send(response, 200, summarize(data, accountId));
    } catch (error) {
      console.error(error);
      send(response, 500, { message: "저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요." });
    }
  }

  return {
    name: "bansanghoe-demand-api",
    configureServer(server) { server.middlewares.use(handle); },
    configurePreviewServer(server) { server.middlewares.use(handle); },
  };
}
