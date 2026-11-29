import { ChevronDown, Download, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MainLayout } from "@/components/layout";
import { Button, Select, Typo } from "@/components/ui";
import { requestCourseCatalog } from "@/features/courses/api";
import { isCatalogDate, source, type CourseCatalog } from "@/features/courses/catalog";
import CourseCatalogInfo from "@/features/courses/CourseCatalogInfo";
import { formatTime } from "@/features/courses/scheduleTime";
import { requestDemand } from "@/features/demand/api";
import { anyAudience, wishAudienceLabel, type Demand } from "@/features/demand/model";
import { buildOperatorReport, operatorCsv } from "@/features/demand/operatorReport";
import s from "./OperatorDashboard.module.scss";

type DashboardData = { catalog: CourseCatalog; demand: Demand };
type DashboardResult = { date: string; revision: number } & (DashboardData | { error: string });
const allAudiences = "__all__";

export default function OperatorDashboard() {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState<DashboardResult>();
  const [revision, setRevision] = useState(0);
  const [category, setCategory] = useState("");
  const [audience, setAudience] = useState<string>();
  const dateParam = params.get("date") ?? "";
  const referenceDate = isCatalogDate(dateParam) ? dateParam : source.defaultDate;
  const current = result?.date === referenceDate && result.revision === revision ? result : undefined;
  const data = current && "catalog" in current ? current : undefined;
  const error = current && "error" in current ? current.error : "";
  const loading = !current;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([requestCourseCatalog(referenceDate, signal), requestDemand(null, "GET", undefined, signal)])
      .then(([catalog, demand]) => {
        if (!signal.aborted) setResult({ date: referenceDate, revision, catalog, demand });
      })
      .catch((failure: Error) => {
        if (!signal.aborted) setResult({ date: referenceDate, revision, error: failure.message });
      });
    return () => controller.abort();
  }, [referenceDate, revision]);

  const audiences = useMemo(() => {
    if (!data) return [];
    const regular = data.catalog.courses.filter((course) => course.kind === "regular");
    const categories = new Set(regular.map((course) => course.category));
    return [...new Set([
      ...regular.flatMap((course) => course.audience ? [course.audience] : []),
      ...data.demand.dailyCounts.flatMap((slot) =>
        slot.audience !== undefined && categories.has(slot.category) ? [slot.audience] : []),
    ])].sort((a, b) => wishAudienceLabel(a).localeCompare(wishAudienceLabel(b), "ko"));
  }, [data]);
  const activeAudience = audience !== undefined && audiences.includes(audience) ? audience : undefined;
  const report = useMemo(() => data
    ? buildOperatorReport(data.catalog.courses, data.demand.dailyCounts, activeAudience)
    : { summaries: [], rows: [] }, [data, activeAudience]);
  const categories = report.summaries.map((summary) => summary.category).sort((a, b) => a.localeCompare(b, "ko"));
  const activeCategory = categories.includes(category) ? category : "";
  const rows = activeCategory ? report.rows.filter((row) => row.category === activeCategory) : report.rows;
  const summaries = activeCategory ? report.summaries.filter((summary) => summary.category === activeCategory) : report.summaries;
  const highestPeak = Math.max(1, ...report.summaries.map((summary) => summary.peak));

  function refresh() {
    setRevision((value) => value + 1);
  }

  function download() {
    if (!data) return;
    const { referenceDate, publishedDate } = data.catalog;
    const csv = operatorCsv(rows, activeAudience, Boolean(data.demand.isMock), referenceDate, publishedDate);
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `이때만나-편성비교-${referenceDate}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <MainLayout>
      <main className={s.dashboard}>
        <header className={s.heading}>
          <Typo as="h1" variant="display" className={s.title}>운영자 대시보드</Typo>
          <div className={s.actions}>
            <Button type="button" variant="secondary" leadingIcon={<RefreshCw aria-hidden="true" />}
              pending={loading} onClick={refresh}>새로고침</Button>
            <Button type="button" leadingIcon={<Download aria-hidden="true" />}
              className={s.exportButton} disabled={loading || rows.length === 0} onClick={download}>CSV 다운로드</Button>
          </div>
        </header>
        <CourseCatalogInfo referenceDate={referenceDate} publishedDate={data?.catalog.publishedDate}
          onDateChange={(date) => setParams({ date }, { replace: true })} />
        {error && <Typo as="p" role="alert" className={s.state}>{error}</Typo>}
        {!data && loading && <Typo as="p" role="status" className={s.state}>강좌와 희망 응답을 불러오고 있어요.</Typo>}

        {data && (
          <>
            <div className={s.toolbar}>
              <div className={s.filters}>
                <label className={s.filter}>
                  종목
                  <span className={s.selectField}>
                    <Select value={activeCategory} onChange={(event) => setCategory(event.target.value)}>
                      <option value="">전체 종목</option>
                      {categories.map((name) => <option key={name} value={name}>{name}</option>)}
                    </Select>
                    <ChevronDown size={16} aria-hidden="true" />
                  </span>
                </label>
                <label className={s.filter}>
                  수강 대상
                  <span className={s.selectField}>
                    <Select value={activeAudience ?? allAudiences}
                      onChange={(event) => setAudience(event.target.value === allAudiences ? undefined : event.target.value)}>
                      <option value={allAudiences}>전체 반 유형</option>
                      {audiences.map((type) => <option key={type} value={type}>{wishAudienceLabel(type)}</option>)}
                    </Select>
                    <ChevronDown size={16} aria-hidden="true" />
                  </span>
                </label>
              </div>
              {data.demand.isMock && <Typo as="p" variant="subtext" className={s.mockNotice}>시연용 가상 응답</Typo>}
            </div>

            <dl className={s.metrics} aria-label="선택 조건 요약">
              <div><dt>기존 정규 강좌</dt><dd>{summaries.reduce((total, item) => total + item.classes, 0)}개</dd></div>
              <div><dt>수요 있는 종목</dt><dd>{summaries.filter(({ peak }) => peak > 0).length}개</dd></div>
              <div><dt>편성 없는 수요 구간</dt><dd>{summaries.reduce((total, item) => total + item.unserved, 0)}곳</dd></div>
            </dl>

            <div className={s.tables}>
              <section className={s.section} aria-labelledby="operator-overview">
                <Typo as="h2" id="operator-overview" variant="headline">종목별 수요</Typo>
                <div className={s.tableScroll} role="region" aria-labelledby="operator-overview" tabIndex={0}>
                  <table className={s.table}>
                    <thead>
                      <tr><th scope="col">종목</th><th scope="col">기존 정규 강좌</th><th scope="col" aria-sort="descending">최대 희망</th></tr>
                    </thead>
                    <tbody>
                      {report.summaries.map(({ category: name, classes, peak }) => (
                        <tr key={name} data-active={name === activeCategory}>
                          <th scope="row">
                            <button type="button" className={s.categoryButton} aria-pressed={name === activeCategory}
                              onClick={() => setCategory(name === activeCategory ? "" : name)}>{name}</button>
                          </th>
                          <td>{classes}개</td>
                          <td>
                            <span className={s.peak}>
                              <span className={s.bar} aria-hidden="true"><span style={{ width: `${peak / highestPeak * 100}%` }} /></span>
                              <strong>{peak}명</strong>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className={s.section} aria-labelledby="operator-comparison">
                <Typo as="h2" id="operator-comparison" variant="headline">시간대별 편성 비교</Typo>
                {rows.length > 0 ? (
                  <div className={s.tableScroll} role="region" aria-labelledby="operator-comparison" tabIndex={0}>
                    <table className={`${s.table} ${s.comparison}`}>
                      <thead>
                        <tr>
                          <th scope="col">종목</th><th scope="col">요일 · 시간</th><th scope="col" aria-sort="descending">희망 인원</th>
                          <th scope="col">기존 편성</th><th scope="col">정원 합계</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={JSON.stringify([row.category, row.day, row.start])}>
                            <th scope="row">{row.category}</th>
                            <td>{row.day} {formatTime(row.start)}–{formatTime(row.end)}</td>
                            <td><strong>{row.responses}명</strong></td>
                            <td>{row.classes > 0 ? `${row.classes}개` : <span className={s.unserved}>편성 없음</span>}</td>
                            <td>{row.capacity}명</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <Typo as="p" role="status" className={s.state}>선택한 조건에 해당하는 편성이나 응답이 없어요.</Typo>}
              </section>
            </div>
            <Typo as="p" variant="subtext" className={s.meta}>
              요일·시간대별 희망 인원을 조회 기준일의 정규 강좌 편성과 비교해요. 희망 인원은 현재까지 등록된 응답이에요.
              {(activeAudience === anyAudience || activeAudience === "") && " 희망 반 유형을 정하지 않은 응답은 전체 기존 편성과 비교해요."}
            </Typo>
          </>
        )}
      </main>
    </MainLayout>
  );
}
