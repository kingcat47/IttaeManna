import { useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { formatTime, minutesPerHour, scheduleEnd, scheduleStart } from "./scheduleTime";
import s from "./TimetableGrid.module.scss";

const hours = (scheduleEnd - scheduleStart) / minutesPerHour;
const ticks = Array.from({ length: hours * 2 + 1 }, (_, index) => ({
  offset: index / 2,
  label: formatTime(scheduleStart + index * (minutesPerHour / 2)),
  halfHour: index % 2 !== 0,
}));

export default function TimetableGrid({ days, labelledBy, scrollTo, renderDay }: {
  days: readonly string[];
  labelledBy: string;
  scrollTo?: number;
  renderDay: (day: string, label: string) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = viewport.current;
    if (!container) return;
    const anchor = container.querySelector<HTMLElement>(`[data-start="${scrollTo}"]`);
    const firstTick = container.querySelector<HTMLElement>("[data-time-tick]");
    container.scrollTop = anchor && firstTick ? Math.max(0, anchor.offsetTop - firstTick.offsetTop - 1) : 0;
  }, [scrollTo]);

  return (
    <>
      <div className={s.scrollHint}>좌우로 밀어서 다른 요일을 볼 수 있어요.</div>
      <div ref={viewport} className={s.viewport} role="region" aria-labelledby={labelledBy} tabIndex={0}>
        <div className={s.grid} style={{ "--days": days.length, "--hours": hours } as CSSProperties}>
          <div className={s.corner}>시간</div>
          {days.map((day) => (
            <div key={day} className={s.day} aria-label={day + "요일"}>{day}<span>요일</span></div>
          ))}
          <div className={s.timeAxis} aria-hidden="true">
            {ticks.map(({ offset, label, halfHour }) => (
              <span key={offset} className={halfHour ? s.halfHour : undefined} data-time-tick
                style={{ "--time-offset": offset } as CSSProperties}>{label}</span>
            ))}
          </div>
          {days.map((day) => (
            <div key={day} className={s.dayColumn} role="group" aria-label={day + "요일"}>
              {renderDay(day, day + "요일")}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function TimetableBlock({ start, end, className, style, ...props }: HTMLAttributes<HTMLDivElement> & {
  start: number;
  end: number;
}) {
  return (
    <div {...props} className={[s.block, className].filter(Boolean).join(" ")} data-start={start}
      style={{
        ...style,
        "--start-offset": (start - scheduleStart) / minutesPerHour,
        "--duration": (Math.min(end, scheduleEnd) - start) / minutesPerHour,
      } as CSSProperties} />
  );
}
