import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { isCatalogDate, isCourseValidOn, selectDatedCourses, source, todayDate } from "../src/features/courses/catalog.ts";
import { courseColumns, normalizeCourse } from "../server/normalizeCourse.ts";

const [csvPath, reportPath, referenceDate = todayDate()] = process.argv.slice(2);
if (!csvPath || !isCatalogDate(referenceDate)) {
  throw new Error("Usage: node scripts/importBundangCourses.mjs SOURCE.csv [EXCLUSIONS.csv] [YYYY-MM-DD]");
}

function parseCsv(text) {
  const records = [];
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\r|\n|$)/gy;
  let record = [];
  let offset = 0;
  while (offset < text.length) {
    field.lastIndex = offset;
    const match = field.exec(text);
    if (!match) throw new Error(`Invalid CSV near position ${offset}`);
    offset = field.lastIndex;
    record.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (match[3] === ",") {
      if (offset === text.length) {
        record.push("");
        records.push(record);
      }
    } else {
      if (record.some(Boolean)) records.push(record);
      record = [];
    }
  }
  return records;
}

const bytes = await readFile(csvPath);
let text;
try {
  text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
} catch {
  text = new TextDecoder("euc-kr", { fatal: true }).decode(bytes);
}
const [headers, ...records] = parseCsv(text);
if (!headers || courseColumns.some((name) => !headers.includes(name)) || new Set(headers).size !== headers.length) {
  throw new Error("CSV headers do not match the public course schema");
}

const courses = [];
const exclusions = [];
const sourceIssues = new Map();
const rawBySerial = new Map();
const rawIds = new Map();
let activeBeforeValidation = 0;

for (const [index, fields] of records.entries()) {
  if (fields.length !== headers.length) throw new Error(`Unexpected field count on record ${index + 1}`);
  const raw = Object.fromEntries(headers.map((header, fieldIndex) => [header, fields[fieldIndex].trim()]));
  const dates = { startDate: raw.시작일, endDate: raw.종료일 };
  const validDates = Object.values(dates).every(isCatalogDate) && dates.startDate <= dates.endDate;
  const active = validDates && isCourseValidOn(dates, referenceDate);
  if (active) activeBeforeValidation++;
  if (raw.강좌번호) rawIds.set(raw.강좌번호, (rawIds.get(raw.강좌번호) ?? 0) + 1);
  const normalized = normalizeCourse(raw);
  if ("reason" in normalized) sourceIssues.set(normalized.reason, (sourceIssues.get(normalized.reason) ?? 0) + 1);
  if (!active || "reason" in normalized) {
    const reason = validDates && !active ? "조회 기준일 유효기간 밖" : normalized.reason;
    exclusions.push({ raw, active, reason });
  }
  if ("course" in normalized) {
    if (rawBySerial.has(normalized.course.serial)) throw new Error(`Duplicate serial number ${normalized.course.serial}`);
    rawBySerial.set(normalized.course.serial, raw);
    courses.push(normalized.course);
  }
}
if (courses.length === 0) throw new Error("CSV has no valid courses");

const { courses: active, duplicates } = selectDatedCourses(courses, referenceDate);
for (const course of duplicates) {
  exclusions.push({ raw: rawBySerial.get(course.serial), active: true, reason: "동일 기준일 강좌번호 중복" });
}
if (active.length + exclusions.length !== records.length) throw new Error("Course and exclusion totals do not reconcile");

const snapshotPath = resolve(import.meta.dirname, "../public", source.snapshotPath);
await mkdir(dirname(snapshotPath), { recursive: true });
await writeFile(snapshotPath, `[\n${courses.map((course) => JSON.stringify(course)).join(",\n")}\n]\n`);

if (reportPath) {
  const csvCell = (value) => {
    const text = String(value);
    const safe = /^[\t\r\n]|^\s*[=+@-]/.test(text) ? "'" + text : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows = [["제외 사유", "기준일에 기간 유효", ...courseColumns], ...exclusions
    .sort((a, b) => Number(b.active) - Number(a.active) || Number(a.raw.일련번호) - Number(b.raw.일련번호))
    .map(({ raw, active, reason }) => [reason, active ? "예" : "아니요", ...courseColumns.map((name) => raw[name])])];
  await mkdir(dirname(resolve(reportPath)), { recursive: true });
  await writeFile(reportPath, "\ufeff" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n");
}

console.log(JSON.stringify({
  referenceDate, sourceRows: records.length, uniqueSourceIds: rawIds.size,
  repeatedSourceIds: [...rawIds.values()].filter((count) => count > 1).length,
  activeBeforeValidation, retainedSnapshotRows: courses.length, activeCourses: active.length,
  activeCategories: Object.keys(Object.groupBy(active, (course) => course.category)).length,
  kinds: Object.fromEntries(Object.entries(Object.groupBy(active, (course) => course.kind)).map(([kind, items]) => [kind, items.length])),
  activeExcluded: exclusions.filter(({ active }) => active).map(({ raw, reason }) => ({ id: raw.강좌번호, name: raw.강좌명, reason })),
  outsideReferenceDate: exclusions.filter(({ reason }) => reason === "조회 기준일 유효기간 밖").length,
  sourceIssues: Object.fromEntries(sourceIssues),
  activeMissingFee: active.filter(({ fee }) => fee === null).map(({ id }) => id),
}, null, 2));
