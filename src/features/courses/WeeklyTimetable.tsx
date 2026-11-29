import { ChevronRight } from "lucide-react";
import { ScheduleCard, ScheduleSwatch, type ScheduleTone } from "@/components/ui";
import { type Course, weekdays } from "./catalog";
import { formatTime, scheduleEnd, scheduleStart, timeToMinutes } from "./scheduleTime";
import TimetableGrid, { TimetableBlock } from "./TimetableGrid";
import s from "./WeeklyTimetable.module.scss";

const weekdayCount = 5;
const audiences = {
  adult: { label: "성인", tone: "blue" },
  youth: { label: "청소년", tone: "green" },
  child: { label: "어린이·유아", tone: "amber" },
  mixed: { label: "혼합·전체", tone: "violet" },
  other: { label: "기타·미표기", tone: "neutral" },
} satisfies Record<string, { label: string; tone: ScheduleTone }>;

type Audience = keyof typeof audiences;
type Entry = { course: Course; start: number; end: number; audience: Audience };
type TimeBlock = { start: number; end: number; entries: Entry[] };
const audienceOrder = Object.keys(audiences) as Audience[];

export interface TimetableGroup {
  day: string;
  period: string;
  items: { course: Course; tone: ScheduleTone }[];
}

interface WeeklyTimetableProps {
  courses: Course[];
  showWeekend: boolean;
  labelledBy: string;
  onSelect: (course: Course) => void;
  onGroupSelect: (group: TimetableGroup) => void;
}

function audienceType(audience: string): Audience {
  const groups = {
    adult: /성인/.test(audience),
    youth: /청소년/.test(audience),
    child: /어린이|유아|아동/.test(audience),
  };
  const included = (Object.keys(groups) as (keyof typeof groups)[]).filter((group) => groups[group]);
  if (included.length > 1 || /전체|누구나/.test(audience)) return "mixed";
  return included[0] ?? "other";
}

function groupOverlaps(entries: Entry[]) {
  const blocks: TimeBlock[] = [];
  for (const entry of entries) {
    const block = blocks.at(-1);
    if (block && entry.start < block.end) {
      block.entries.push(entry);
      block.end = Math.max(block.end, entry.end);
    } else {
      blocks.push({ start: entry.start, end: entry.end, entries: [entry] });
    }
  }
  return blocks;
}

function cardTitle(name: string) {
  const withoutTime = name.replace(/^(\s*(?:\([^()]*\)\s*)*)\d{1,2}시(?:\s*\d{1,2}분)?\s*/, "$1").trim();
  const ageNote = withoutTime.search(/[[(]\s*\d{1,2}\s*(?:세|년)/);
  return (ageNote > 0 ? withoutTime.slice(0, ageNote).trimEnd() : withoutTime) || name;
}

export default function WeeklyTimetable({ courses, showWeekend, labelledBy, onSelect, onGroupSelect }: WeeklyTimetableProps) {
  const entries = courses.flatMap((course) => {
    const [from, to] = course.period.split("-");
    if (!from || !to) return [];
    const start = timeToMinutes(from);
    const end = timeToMinutes(to);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end || start < scheduleStart || start >= scheduleEnd) {
      return [];
    }
    return [{ course, start, end, audience: audienceType(course.audience) }];
  }).sort((a, b) => a.start - b.start || a.end - b.end);

  const days = showWeekend ? weekdays : weekdays.slice(0, weekdayCount);
  const visibleAudiences = new Set(entries.map(({ audience }) => audience));
  const firstStart = entries[0]?.start;

  return (
    <div className={s.timetable}>
      <TimetableGrid days={days} labelledBy={labelledBy} scrollTo={firstStart}
        renderDay={(day, label) => {
          const blocks = groupOverlaps(entries.filter(({ course }) => course.days.split(",").includes(day)));

          return blocks.map(({ start, end, entries: group }) => {
            const [{ course, audience }] = group;
            const period = `${formatTime(start)}–${formatTime(end)}`;
            const tone = group.every((entry) => entry.audience === audience) ? audiences[audience].tone : "neutral";
            return (
              <TimetableBlock key={start} start={start} end={end}>
                {group.length > 1 ? (
                  <ScheduleCard title={`강좌 ${group.length}개`} time={period} tone={tone}
                    trailingIcon={<ChevronRight size={14} />}
                    aria-label={`${label} ${period}, 겹치는 강좌 ${group.length}개 보기`}
                    aria-haspopup="dialog"
                    onClick={() => onGroupSelect({
                      day: label,
                      period,
                      items: group.map((entry) => ({ course: entry.course, tone: audiences[entry.audience].tone })),
                    })} />
                ) : (
                  <ScheduleCard title={cardTitle(course.name)} time={period} tone={tone}
                    aria-label={`${label} ${period}, ${course.name}, ${course.audience || "대상 미표기"}`}
                    aria-haspopup="dialog" onClick={() => onSelect(course)} />
                )}
              </TimetableBlock>
            );
          });
        }} />
      {visibleAudiences.size > 0 && (
        <div className={s.legendFooter}>
          <ul className={s.legend} aria-label="수강대상별 색상">
            {audienceOrder.filter((audience) => visibleAudiences.has(audience)).map((audience) => (
              <li key={audience}><ScheduleSwatch tone={audiences[audience].tone} />{audiences[audience].label}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
