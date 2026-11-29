import { isCatalogDate, makeCourseCatalog, source, type Course, type CourseCatalog } from "./catalog";

export async function requestCourseCatalog(referenceDate: string, signal: AbortSignal): Promise<CourseCatalog> {
  if (!isCatalogDate(referenceDate)) throw new Error("조회 기준일을 확인해 주세요.");
  try {
    const response = await fetch(`/api/courses?${new URLSearchParams({ date: referenceDate })}`, { signal });
    if (response.ok) {
      const catalog = await response.json() as CourseCatalog;
      if (Array.isArray(catalog?.courses) && catalog.referenceDate === referenceDate && isCatalogDate(catalog.publishedDate)) return catalog;
    }
  } catch {
    signal.throwIfAborted();
  }

  const response = await fetch(`${import.meta.env.BASE_URL}${source.snapshotPath}`, { signal });
  const courses = response.ok ? await response.json().catch(() => null) : null;
  if (!Array.isArray(courses)) throw new Error("공개 강좌 자료를 불러오지 못했어요.");
  return makeCourseCatalog(courses as Course[], referenceDate, "snapshot");
}
