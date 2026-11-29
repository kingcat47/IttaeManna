import { useEffect, useId, useRef } from "react";
import { Input, Typo } from "@/components/ui";
import { isCatalogDate, source } from "./catalog";
import s from "./CourseCatalogInfo.module.scss";

export default function CourseCatalogInfo({ referenceDate, publishedDate = source.publishedDate, onDateChange }: {
  referenceDate: string;
  publishedDate?: string;
  onDateChange: (date: string) => void;
}) {
  const dateId = useId();
  const dateInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (dateInput.current && dateInput.current.value !== referenceDate) dateInput.current.value = referenceDate;
  }, [referenceDate]);
  return (
    <div className={s.info}>
      <div className={s.date}>
        <label htmlFor={dateId}>조회 기준일</label>
        <Input ref={dateInput} id={dateId} type="date" defaultValue={referenceDate} min="1000-01-01" max="9999-12-31"
          onInput={(event) => {
            const date = event.currentTarget.value;
            if (date !== referenceDate && isCatalogDate(date)) onDateChange(date);
          }} />
      </div>
      <div>
        <Typo as="p" variant="subtext" className={s.meta}>
          <a href={source.url}>공공데이터 공개일</a> <time dateTime={publishedDate}>{publishedDate}</time>
        </Typo>
        <Typo as="p" variant="subtext" className={s.meta}>
          조회 기준일에 유효한 공개 강좌 자료예요. 실제 수강신청 가능 여부는 <a href={source.registrationStatus}>센터 실시간 등록현황</a>에서 확인하세요.
        </Typo>
      </div>
    </div>
  );
}
