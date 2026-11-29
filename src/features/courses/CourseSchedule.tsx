import { ChevronRight } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Button, Dialog, ScheduleSwatch, Typo } from "@/components/ui";
import { formatDays, source, type Course, type CourseCatalog } from "./catalog";
import { timeToMinutes } from "./scheduleTime";
import WeeklyTimetable, { type TimetableGroup } from "./WeeklyTimetable";
import s from "./CourseSchedule.module.scss";

const formatFee = new Intl.NumberFormat("ko-KR");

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
  const showWeekend = categoryCourses.some((course) => /[토일]/.test(course.days));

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
        <Typo as="h2" id={headingId} variant="headline" className={s.title}>주간 시간표</Typo>
        {timeFilter}
      </header>
      {visibleCourses.length === 0 && <Typo as="p" className={s.empty} role="status">조건에 맞는 강좌가 없어요.</Typo>}
      <WeeklyTimetable courses={visibleCourses} showWeekend={showWeekend} labelledBy={headingId}
        onSelect={setSelected} onGroupSelect={setGroup} />
      {visibleCourses.length > 0 && (
        <details className={s.listView}>
          <summary>강좌 목록으로 보기</summary>
          <div className={s.tableWrap}>
            <table aria-label="공개 강좌 시간표" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col">강좌</th>
                  <th role="columnheader" scope="col">강습시간</th>
                  <th role="columnheader" scope="col">요일</th>
                  <th role="columnheader" scope="col">대상</th>
                  <th role="columnheader" scope="col">정원</th>
                  <th role="columnheader" scope="col">수강료</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {visibleCourses.map((course) => (
                  <tr key={course.id} role="row">
                    <th role="rowheader" scope="row">
                      <button type="button" className={s.courseName} onClick={() => setSelected(course)}>{course.name}</button>
                    </th>
                    <td role="cell" data-label="강습시간">{course.period.replace("-", "–")}</td>
                    <td role="cell" data-label="요일">{formatDays(course.days)}</td>
                    <td role="cell" data-label="대상">{course.audience}</td>
                    <td role="cell" data-label="정원">{course.capacity}명</td>
                    <td role="cell" data-label="수강료">{formatFee.format(course.fee)}원</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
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
              <div><dt>요일</dt><dd>{formatDays(selected.days)}</dd></div>
              <div><dt>강습시간</dt><dd>{selected.period.replace("-", "–")}</dd></div>
              <div><dt>대상</dt><dd>{selected.audience}</dd></div>
              <div><dt>정원</dt><dd>{selected.capacity}명</dd></div>
              <div><dt>수강료</dt><dd>{formatFee.format(selected.fee)}원</dd></div>
            </dl>
            <div className={s.links}>
              {group && (
                <Button type="button" variant="secondary" onClick={() => setSelected(null)}>겹치는 강좌 목록</Button>
              )}
              <a href={source.registrationStatus}>실시간 등록현황</a>
              <a href={source.enrollment}>공식 수강신청</a>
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
