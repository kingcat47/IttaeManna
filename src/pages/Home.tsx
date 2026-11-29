import { ArrowLeft, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { MainLayout } from "@/components/layout";
import { Button, Select, Typo } from "@/components/ui";
import { useAuthUser } from "@/features/auth/firebase";
import CourseCategories from "@/features/courses/CourseCategories";
import CourseCatalogInfo from "@/features/courses/CourseCatalogInfo";
import { requestCourseCatalog } from "@/features/courses/api";
import { getCategoryImage } from "@/features/courses/categoryImages";
import { isCatalogDate, source, type CourseCatalog } from "@/features/courses/catalog";
import { halfHourStarts } from "@/features/courses/scheduleTime";
import CourseDemand from "@/features/demand/CourseDemand";
import type { Slot } from "@/features/demand/model";
import s from "./Home.module.scss";

export default function Home() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState<CourseCatalog | { referenceDate: string; error: string }>();
  const [search, setSearch] = useState("");
  const dateParam = params.get("date") ?? "";
  const referenceDate = isCatalogDate(dateParam) ? dateParam : source.defaultDate;
  const current = result?.referenceDate === referenceDate ? result : undefined;
  const catalog = current && "courses" in current ? current : undefined;
  const requestedCategory = params.get("category") ?? state?.availabilityCategory;
  const category = catalog?.courses.find((course) => course.category === requestedCategory)?.category;
  const returnedDraft = category && category === state?.availabilityCategory ? {
    category,
    days: typeof state.availabilityDays === "string" ? state.availabilityDays : "",
    time: typeof state.availabilityTime === "string" ? state.availabilityTime : "",
    endTime: typeof state.availabilityEndTime === "string" ? state.availabilityEndTime : undefined,
    audience: typeof state.availabilityAudience === "string" ? state.availabilityAudience : undefined,
  } : null;
  const initialFilter = returnedDraft
    ? typeof state.availabilityFilter === "string" ? state.availabilityFilter : returnedDraft.time
    : "";

  useEffect(() => {
    const controller = new AbortController();
    requestCourseCatalog(referenceDate, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setResult(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ referenceDate, error: "공개 강좌 자료를 불러오지 못했어요." });
      });
    return () => controller.abort();
  }, [referenceDate]);

  return (
    <MainLayout>
      <main className={s.page}>
        <CourseCatalogInfo referenceDate={referenceDate} publishedDate={catalog?.publishedDate} onDateChange={(date) => {
          const next = new URLSearchParams(params);
          next.set("date", date);
          setParams(next, { replace: true });
        }} />
        {!current && <Typo as="p" role="status">공개 강좌 자료를 불러오고 있어요.</Typo>}
        {current && "error" in current && <Typo as="p" role="alert">{current.error}</Typo>}
        {catalog && (category ? (
          <CourseCategoryPage key={`${category}:${referenceDate}`} catalog={catalog} category={category}
            suppliedDraft={returnedDraft} initialFilter={initialFilter} onBack={() => {
              if (state?.fromCourseCategories === true && state.referenceDate === referenceDate) void navigate(-1);
              else void navigate({ pathname: "/", search: `?${new URLSearchParams({ date: referenceDate })}` }, { replace: true });
            }} />
        ) : <CourseCategories courses={catalog.courses} referenceDate={referenceDate} search={search} onSearch={setSearch} />)}
      </main>
    </MainLayout>
  );
}

function CourseCategoryPage({ catalog, category, suppliedDraft, initialFilter, onBack }: {
  catalog: CourseCatalog;
  category: string;
  suppliedDraft: Slot | null;
  initialFilter: string;
  onBack: () => void;
}) {
  const user = useAuthUser();
  const [time, setTime] = useState(initialFilter);
  const [draft, setDraft] = useState(suppliedDraft);
  const photo = getCategoryImage(category);
  const startTimes = [...new Set([
    ...halfHourStarts.filter((start) => start.endsWith(":00")),
    ...catalog.courses.filter((course) => course.category === category).map((course) => course.time),
  ])].sort();

  useEffect(() => {
    document.getElementById("category-title")?.focus();
  }, []);

  return (
    <>
      <header className={photo ? `${s.intro} ${s.introWithPhoto}` : s.intro}>
        {photo && <img className={s.categoryPhoto} src={photo} alt="" />}
        <Button type="button" variant="secondary" className={s.backButton}
          leadingIcon={<ArrowLeft aria-hidden="true" />} onClick={onBack}>뒤로가기</Button>
        <Typo as="h1" id="category-title" variant="display" tabIndex={-1} className={s.title}>{category} 시간표</Typo>
      </header>
      <CourseDemand key={user?.uid ?? "public"} user={user} catalog={catalog} category={category} time={time}
        timeFilter={(
          <div className={s.timeFilter}>
            <Select aria-label="시작 시간" className={s.timeSelect} value={time}
              onChange={(event) => setTime(event.target.value)}>
              <option value="">전체 시간</option>
              {startTimes.map((start) => <option key={start} value={start}>{start} 이후</option>)}
            </Select>
            <ChevronDown className={s.timeSelectIcon} size={16} aria-hidden="true" />
          </div>
        )}
        draft={draft} onDraftChange={setDraft} />
    </>
  );
}
