import { ChevronDown } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Select, Typo } from "@/components/ui";
import { weekdays } from "../courses/catalog";
import { formatTime, minutesPerHour, scheduleEnd, scheduleStart } from "../courses/scheduleTime";
import s from "./DemandChart.module.scss";

type Period = { start: number; end: number; responses: number };
type DailyPeriod = Period & { day: string };

const dayLength = scheduleEnd - scheduleStart;
const ticks = Array.from({ length: dayLength / (2 * minutesPerHour) + 1 }, (_, index) =>
  scheduleStart + index * 2 * minutesPerHour,
);

function sumByTime(periods: readonly Period[]) {
  const changes = new Map<number, number>([[scheduleStart, 0], [scheduleEnd, 0]]);
  for (const period of periods) {
    const start = Math.max(scheduleStart, period.start);
    const end = Math.min(scheduleEnd, period.end);
    if (start >= end) continue;
    changes.set(start, (changes.get(start) ?? 0) + period.responses);
    changes.set(end, (changes.get(end) ?? 0) - period.responses);
  }

  const boundaries = [...changes.keys()].sort((a, b) => a - b);
  const spans: Period[] = [];
  let responses = 0;
  for (let index = 0; index < boundaries.length - 1; index++) {
    const start = boundaries[index];
    const end = boundaries[index + 1];
    responses += changes.get(start) ?? 0;
    const last = spans.at(-1);
    if (last?.responses === responses) last.end = end;
    else spans.push({ start, end, responses });
  }
  return spans;
}

export default function DemandChart({ periods, day, onDayChange }: {
  periods: DailyPeriod[];
  day: string;
  onDayChange: (day: string) => void;
}) {
  const [selectedStart, setSelectedStart] = useState<number>();
  const spans = sumByTime(day ? periods.filter((period) => period.day === day) : periods);
  const peak = spans.reduce((highest, span) => span.responses > highest.responses ? span : highest);
  const unit = day ? "명" : "건";
  const inspected = spans.find(({ start }) => start === selectedStart);
  const selected = inspected ?? peak;
  const highestCount = day ? periods.reduce((highest, period) => Math.max(highest, period.responses), 0) : peak.responses;
  const step = Math.max(1, Math.ceil(highestCount / 4));
  const ceiling = Math.max(1, Math.ceil(highestCount / step)) * step;
  const counts = Array.from({ length: ceiling / step + 1 }, (_, index) => index * step);

  return (
    <figure className={s.chart} aria-label="시간대별 희망 응답 그래프">
      <figcaption className={s.caption}>
        <div className={s.dayFilter}>
          <Select aria-label="그래프 요일" value={day} onChange={(event) => {
            setSelectedStart(undefined);
            onDayChange(event.target.value);
          }}>
            <option value="">전체 요일</option>
            {weekdays.map((weekday) => <option key={weekday} value={weekday}>{weekday}요일</option>)}
          </Select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
        {peak.responses > 0 && (
          <p className={s.readout} aria-live="polite">
            {!inspected && <span>최다 구간</span>}
            <strong>{formatTime(selected.start)}–{formatTime(selected.end)}</strong>
            <strong>{selected.responses}{unit}</strong>
          </p>
        )}
      </figcaption>
      {peak.responses === 0 ? (
        <Typo as="p" variant="subtext" className={s.empty} role="status">
          {day ? `${day}요일에는 희망 응답이 없어요.` : "선택한 반 유형에는 아직 응답이 없어요."}
        </Typo>
      ) : (
        <div className={s.frame}>
          <div className={s.plot}>
            {counts.map((count) => (
              <div key={count} className={s.gridline} style={{ bottom: `${count / ceiling * 100}%` }} aria-hidden="true">
                <span>{count}</span>
              </div>
            ))}
            <div className={s.spans}>
              {spans.map(({ start, end, responses }) => (
                <button key={start} type="button" className={s.span}
                  data-selected={selected.start === start}
                  style={{ flexGrow: end - start, "--fill": `${responses / ceiling * 100}%` } as CSSProperties}
                  aria-label={`${formatTime(start)}–${formatTime(end)}, 희망 ${responses}${unit}`}
                  onPointerEnter={() => setSelectedStart(start)} onFocus={() => setSelectedStart(start)}
                  onClick={() => setSelectedStart(start)}>
                  <span className={s.area} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <div className={s.axis} aria-hidden="true">
            {ticks.map((time, index) => (
              <span key={time} data-minor={index % 2 === 1}
                style={{ left: `${(time - scheduleStart) / dayLength * 100}%` }}>{formatTime(time)}</span>
            ))}
          </div>
        </div>
      )}
    </figure>
  );
}
