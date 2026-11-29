import { ChevronDown } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Select, Typo } from "@/components/ui";
import { weekdays } from "../courses/catalog";
import { formatTime, minutesPerHour, scheduleEnd, timeToMinutes } from "../courses/scheduleTime";
import TimetableGrid, { TimetableBlock } from "../courses/TimetableGrid";
import DemandChart from "./DemandChart";
import { anyAudience, wishAudienceLabel, type CountedDaySlot } from "./model";
import s from "./DemandTimetable.module.scss";

export default function DemandTimetable({ category, counts, audiences, headingId, refreshAction, notice }: {
  category: string;
  counts?: CountedDaySlot[];
  audiences: string[];
  headingId: string;
  refreshAction: ReactNode;
  notice?: ReactNode;
}) {
  const [filter, setFilter] = useState<string>();
  const [view, setView] = useState<"timetable" | "chart">("timetable");
  const [chartDay, setChartDay] = useState("");
  const categoryCounts = counts?.filter((slot) => slot.category === category) ?? [];
  const options = [...new Set([...audiences, anyAudience, ...categoryCounts.flatMap(({ audience }) =>
    audience === undefined ? [] : [audience],
  )])];
  const activeAudience = filter !== undefined && options.includes(filter) ? filter : undefined;
  const periods = categoryCounts
    .filter(({ audience, responses }) => audience === activeAudience && responses > 0)
    .map(({ day, time, endTime, responses }) => {
      const start = timeToMinutes(time);
      const end = endTime ? timeToMinutes(endTime) : Math.min(start + minutesPerHour / 2, scheduleEnd);
      return { day, start, end, responses };
    }).filter(({ start, end }) => start < end);
  const maxResponses = Math.max(0, ...periods.map(({ responses }) => responses));
  const firstResponse = periods.length ? Math.min(...periods.map(({ start }) => start)) : undefined;

  return (
    <div className={s.timetable}>
      <header className={s.toolbar}>
        <Typo as="h2" id={headingId} variant="headline" className={s.title}>전체 희망 시간 분포</Typo>
        <div className={s.controls}>
          {counts && (
            <div className={s.viewPicker} role="group" aria-label="희망 시간 분포 보기">
              <button type="button" aria-pressed={view === "timetable"} onClick={() => setView("timetable")}>시간표</button>
              <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")}>그래프</button>
            </div>
          )}
          <div className={s.dataControls}>
            {counts && (
              <div className={s.filter}>
                <Select aria-label="반 유형 필터" className={s.audienceSelect} value={activeAudience ?? "__all__"} onChange={(event) =>
                  setFilter(event.target.value === "__all__" ? undefined : event.target.value)
                }>
                  <option value="__all__">전체 반 유형</option>
                  {options.map((option) => <option value={option} key={option}>{wishAudienceLabel(option)}</option>)}
                </Select>
                <ChevronDown className={s.selectIcon} size={16} aria-hidden="true" />
              </div>
            )}
            {refreshAction}
          </div>
        </div>
      </header>
      {notice}
      {counts && (
        <>
          {view === "chart" ? <DemandChart periods={periods} day={chartDay} onDayChange={setChartDay} /> : (
            <TimetableGrid days={weekdays} labelledBy={headingId} scrollTo={firstResponse}
              renderDay={(day, label) => periods.filter((period) => period.day === day).map(({ start, end, responses }) => {
                const description = `${label} ${formatTime(start)}–${formatTime(end)}, 희망 ${responses}명`;
                return (
                  <TimetableBlock key={start} start={start} end={end} className={s.period}
                    role="img" aria-label={description} title={description}
                    style={{ "--strength": `${20 + 60 * responses / maxResponses}%` } as CSSProperties}>
                    <span className={s.count}>{responses}명</span>
                  </TimetableBlock>
                );
              })} />
          )}
          {view === "timetable" && (
            <footer className={s.footer}>
              <Typo as="p" variant="subtext">
                {maxResponses === 0 ? "선택한 반 유형에는 아직 응답이 없어요." : "요일·시각별로 계정당 한 명을 집계해요."}
              </Typo>
              {maxResponses > 0 && (
                <div className={s.legend}>
                  <span>적음</span><span className={s.scale} aria-hidden="true" /><span>많음</span>
                </div>
              )}
            </footer>
          )}
          {view === "chart" && !chartDay && maxResponses > 0 && (
            <Typo as="p" variant="subtext" className={s.footer}>여러 요일을 선택한 응답은 요일마다 한 번씩 포함돼요.</Typo>
          )}
        </>
      )}
    </div>
  );
}
