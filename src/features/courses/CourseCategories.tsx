import {
  Activity, Bike, CircleDot, Dribbble, Dumbbell, Flag, Flower2, Footprints,
  LifeBuoy, Music2, PersonStanding, Search, Snowflake, Swords, Waves, type LucideIcon,
} from "lucide-react";
import { createSearchParams, Link } from "react-router-dom";
import { Input, Typo } from "@/components/ui";
import type { Course } from "./catalog";
import { getCategoryImage } from "./categoryImages";
import s from "./CourseCategories.module.scss";

const icons = new Map<string, LucideIcon>(Object.entries({
  검도: Swords, 골프: Flag, 농구: Dribbble, 배드민턴: Activity, 생존수영: LifeBuoy,
  성장스트레칭: PersonStanding, 수영: Waves, 스케이트: Snowflake, 스피닝바이크: Bike,
  아쿠아로빅: Waves, 아쿠아워킹: Footprints, 에어로빅: Activity, 요가: Flower2,
  탁구: CircleDot, 필라테스: PersonStanding, 헬스: Dumbbell, 헬스핏바디: Dumbbell,
}));

function normalize(value: string) {
  return value.replace(/\s+/g, "").toLowerCase();
}

export default function CourseCategories({ courses, referenceDate, search, onSearch }: {
  courses: Course[];
  referenceDate: string;
  search: string;
  onSearch: (value: string) => void;
}) {
  const keyword = normalize(search);
  const totals = new Map<string, number>();
  for (const { category } of courses) totals.set(category, (totals.get(category) ?? 0) + 1);
  const regular = new Set(courses.filter((course) => course.kind === "regular").map((course) => course.category));
  const displayed = [...totals.entries()]
    .filter(([name]) => normalize(name).includes(keyword))
    .sort(([a], [b]) => a.localeCompare(b, "ko"));
  const sections = [
    { title: "", items: displayed.filter(([name]) => regular.has(name)) },
    { title: "특강·단체 프로그램", items: displayed.filter(([name]) => !regular.has(name)) },
  ];

  return (
    <section className={s.programs} aria-labelledby="programs-title">
      <header className={s.header}>
        <Typo as="h1" id="programs-title" variant="display">종목·강좌</Typo>
        <Input aria-label="종목 검색" type="search" fullWidth value={search} placeholder="종목명을 입력하세요"
          onChange={(event) => onSearch(event.target.value)} leftIcon={<Search size={18} aria-hidden="true" />} />
      </header>
      {displayed.length ? sections.filter(({ items }) => items.length > 0).map(({ title, items }) => (
        <div className={s.programs} key={title}>
          {title && <Typo as="h2" variant="headline">{title}</Typo>}
          <ul className={s.grid}>
          {items.map(([name, count], index) => {
            const key = normalize(name);
            const photo = getCategoryImage(name);
            const Icon = icons.get(key) ?? (/댄스|발레/.test(name) ? Music2 : Activity);
            return (
              <li key={name}>
                <Link to={{ pathname: "/", search: createSearchParams({ category: name, date: referenceDate }).toString() }}
                  state={{ fromCourseCategories: true, referenceDate }} className={s.card}>
                  <div className={s.cardMedia}>
                    {photo ? (
                      <img
                        className={s.cardPhoto}
                        src={photo}
                        alt=""
                        width={504}
                        height={334}
                        loading={index < 4 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    ) : <Icon size={32} aria-hidden="true" />}
                  </div>
                  <div className={s.cardText}>
                    <Typo as={title ? "h3" : "h2"} variant="bodyLarge">{name}</Typo>
                    <Typo as="p" variant="subtext" className={s.meta}>강좌 {count}개</Typo>
                  </div>
                </Link>
              </li>
            );
          })}
          </ul>
        </div>
      )) : <Typo as="p" className={s.empty}>{courses.length ? "검색한 종목이 없어요." : "조회 기준일에 유효한 강좌가 없어요."}</Typo>}
    </section>
  );
}
