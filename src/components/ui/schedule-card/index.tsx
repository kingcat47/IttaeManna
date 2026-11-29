import type { ButtonHTMLAttributes, ReactNode } from "react";
import s from "./styles.module.scss";

export type ScheduleTone = "blue" | "green" | "amber" | "violet" | "neutral";

interface ScheduleCardProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "title" | "type"> {
  title: string;
  time: string;
  tone?: ScheduleTone;
  trailingIcon?: ReactNode;
}

export function ScheduleSwatch({ tone }: { tone: ScheduleTone }) {
  return <span className={s.swatch} data-tone={tone} aria-hidden="true" />;
}

export default function ScheduleCard({
  title,
  time,
  tone = "neutral",
  trailingIcon,
  className,
  ...props
}: ScheduleCardProps) {
  return (
    <button type="button" className={[s.card, className].filter(Boolean).join(" ")} data-tone={tone} {...props}>
      <span className={s.content}>
        <span className={s.time}>{time}</span>
        <span className={s.heading}>
          <strong className={s.title}>{title}</strong>
          {trailingIcon && <span className={s.icon} aria-hidden="true">{trailingIcon}</span>}
        </span>
      </span>
    </button>
  );
}
