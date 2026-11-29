import type { SelectHTMLAttributes } from "react";
import s from "./styles.module.scss";

export default function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={[s.select, className].filter(Boolean).join(" ")} {...props} />;
}
