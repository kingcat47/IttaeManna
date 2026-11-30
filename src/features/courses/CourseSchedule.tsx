import { ChevronRight } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Button, Dialog, ScheduleSwatch, Typo } from "@/components/ui";
import { courseKinds, formatDays, ongoingEndDate, source, type Course, type CourseCatalog } from "./catalog";
import { timeToMinutes } from "./scheduleTime";
import WeeklyTimetable, { type TimetableGroup } from "./WeeklyTimetable";
import s from "./CourseSchedule.module.scss";

const formatFee = new Intl.NumberFormat("ko-KR");

function feeLabel(fee: Course["fee"]) {
  return fee === null ? "미표기" : `${formatFee.format(fee)}원`;
}

function capacityLabel({ capacity, kind }: Course) {
  return kind === "group" ? `${capacity} (단위 미표기)` : `${capacity}명`;
}

interface CourseScheduleProps {
  catalog: CourseCatalog;
  category: string;
  time: string;
  timeFilter: ReactNode;
}

export default function CourseSchedule({ catalog, category, time, timeFilter }: CourseScheduleProps) {
  const headingId = useId();
  const [selected, setSelected] = useState<Course | null>(null);
  const [group, setGroup] = useState<TimetableGroup | null>(null);
  const detailTitle = useId();
  const categoryCourses = catalog.courses.filter((course) => course.category === category);
  const from = time ? timeToMinutes(time) : null;
  const visibleCourses = from === null ? categoryCourses : categoryCourses.filter((course) => timeToMinutes(course.time) >= from);
  const regularCourses = visibleCourses.filter((course) => course.kind === "regular");
  const specialCourses = visibleCourses.filter((course) => course.kind !== "regular");
  const hasRegular = categoryCourses.some((course) => course.kind === "regular");
  const showWeekend = categoryCourses.some((course) => course.kind === "regular" && /[토일]/.test(course.days));

  useEffect(() => {
    if (!selected && !group) return;
    document.getElementById(detailTitle)?.focus({ preventScroll: true });
  }, [selected, group, detailTitle]);

  function closeDetails() {
    setSelected(null);
    setGroup(null);
  }

  return (
    <section className={s.schedule} aria-labelledby={headingId}>
      <header className={s.toolbar}>
        <Typo as="h2" id={headingId} variant="headline" className={s.title}>{hasRegular ? "주간 시간표" : "특강·단체 공개 강좌"}</Typo>
        {timeFilter}
      </header>
      {visibleCourses.length === 0 && <Typo as="p" className={s.empty} role="status">조건에 맞는 강좌가 없어요.</Typo>}
      {hasRegular && <WeeklyTimetable courses={regularCourses} showWeekend={showWeekend} labelledBy={headingId}
        onSelect={setSelected} onGroupSelect={setGroup} />}
      {regularCourses.length > 0 && (
        <details className={s.listView}>
          <summary>강좌 목록으로 보기</summary>
          <CourseList courses={regularCourses} title="정규 공개 강좌" onSelect={setSelected} />
        </details>
      )}
      {specialCourses.length > 0 && (
        <div className={s.listView}>
          {hasRegular && <Typo as="h3" variant="bodyLarge">특강·단체 공개 강좌</Typo>}
          <Typo as="p" variant="subtext" className={s.meta}>실제 강습 날짜와 신청 대상은 센터 공지를 확인하세요.</Typo>
          <CourseList courses={specialCourses} title="특강·단체 공개 강좌" onSelect={setSelected} />
        </div>
      )}
      <div className={s.links}>
        <a href={source.officialSchedule}>센터 공식 시간표</a>
        <a href={source.registrationStatus}>실시간 등록현황</a>
        <a href={source.enrollment}>공식 수강신청</a>
        <a href={source.url}>공개 데이터 출처</a>
      </div>
      <Dialog open={Boolean(selected || group)} className={group ? `${s.dialog} ${s.groupDialog}` : s.dialog}
        labelledBy={detailTitle} onCancel={(event) => {
          event.preventDefault();
          closeDetails();
        }}>
        {selected ? (
          <>
            <Typo as="h2" id={detailTitle} variant="headline" tabIndex={-1}>{selected.name}</Typo>
            <dl>
              {selected.kind !== "regular" && <div><dt>강좌 유형</dt><dd>{courseKinds[selected.kind]}</dd></div>}
              <div><dt>요일</dt><dd>{selected.sourceDays ?? formatDays(selected.days)}</dd></div>
              <div><dt>강습시간</dt><dd>{selected.period.replace("-", "–")}</dd></div>
              <div><dt>대상</dt><dd>{selected.audience || "미표기"}</dd></div>
              <div><dt>{selected.kind === "group" ? "공개 자료 정원" : "정원"}</dt><dd>{capacityLabel(selected)}</dd></div>
              {selected.kind === "group" ? (
                <>
                  <div><dt>1인 수강료</dt><dd>공개 자료에 없음</dd></div>
                  {selected.fee !== null && (
                    <div><dt>공개 자료 금액</dt><dd>{feeLabel(selected.fee)} <span className={s.meta}>(산정 기준 미표기)</span></dd></div>
                  )}
                </>
              ) : (
                <div><dt>수강료</dt><dd>{feeLabel(selected.fee)}</dd></div>
              )}
              <div><dt>자료 유효기간</dt><dd>{selected.startDate} ~ {selected.endDate === ongoingEndDate ? "종료일 미정" : selected.endDate}</dd></div>
            </dl>
            <div className={s.links}>
              {group && (
                <Button type="button" variant="secondary" onClick={() => setSelected(null)}>겹치는 강좌 목록</Button>
              )}
              {selected.kind === "group" ? <a href={source.contact}>센터 문의 안내</a> : (
                <>
                  <a href={source.registrationStatus}>실시간 등록현황</a>
                  <a href={source.enrollment}>공식 수강신청</a>
                </>
              )}
              <Button type="button" variant="secondary" onClick={closeDetails}>닫기</Button>
            </div>
          </>
        ) : group && (
          <>
            <header className={s.groupHeading}>
              <Typo as="h2" id={detailTitle} variant="headline" tabIndex={-1}>겹치는 강좌 {group.items.length}개</Typo>
              <Typo as="p" variant="subtext" className={s.meta}>{group.day} · {group.period}</Typo>
            </header>
            <ul className={s.groupCourses}>
              {group.items.map(({ course, tone }) => (
                <li key={course.id}>
                  <button type="button" className={s.groupCourse} onClick={() => setSelected(course)}>
                    <span className={s.groupTime}>{course.period.replace("-", "–")}</span>
                    <span className={s.groupCourseInfo}>
                      <strong>{course.name}</strong>
                      <span className={s.groupAudience}>
                        <ScheduleSwatch tone={tone} />
                        {course.audience || "대상 미표기"}
                      </span>
                    </span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className={s.dialogActions}>
              <Button type="button" variant="secondary" onClick={closeDetails}>닫기</Button>
            </div>
          </>
        )}
      </Dialog>
    </section>
  );
}

function CourseList({ courses, title, onSelect }: { courses: Course[]; title: string; onSelect: (course: Course) => void }) {
  return (
    <div className={s.tableWrap}>
      <table aria-label={title} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {["강좌", "강습시간", "요일", "대상", "정원", "수강료"].map((label) =>
              <th key={label} role="columnheader" scope="col">{label}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {courses.map((course) => (
            <tr key={course.id} role="row">
              <th role="rowheader" scope="row">
                <button type="button" className={s.courseName} onClick={() => onSelect(course)}>{course.name}</button>
              </th>
              <td role="cell" data-label="강습시간">{course.period.replace("-", "–")}</td>
              <td role="cell" data-label="요일">{course.sourceDays ?? formatDays(course.days)}</td>
              <td role="cell" data-label="대상">{course.audience || "미표기"}</td>
              <td role="cell" data-label="정원">{capacityLabel(course)}</td>
              <td role="cell" data-label="수강료">{course.kind === "group" ? "1인 요금 미공개" : feeLabel(course.fee)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
