import { useEffect, useId, useRef } from "react";
import { Input } from "@/components/ui";
import { isCatalogDate } from "./catalog";
import s from "./CourseCatalogInfo.module.scss";

export default function CourseCatalogInfo({ referenceDate, onDateChange }: {
  referenceDate: string;
  onDateChange: (date: string) => void;
}) {
  const dateId = useId();
  const dateInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (dateInput.current && dateInput.current.value !== referenceDate) dateInput.current.value = referenceDate;
  }, [referenceDate]);
  return (
    <div className={s.date}>
      <label htmlFor={dateId}>조회 기준일</label>
      <Input ref={dateInput} id={dateId} type="date" defaultValue={referenceDate} min="1000-01-01" max="9999-12-31"
        onInput={(event) => {
          const date = event.currentTarget.value;
          if (date !== referenceDate && isCatalogDate(date)) onDateChange(date);
        }} />
    </div>
  );
}
