import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import s from "./styles.module.scss";

type DialogProps = Omit<ComponentPropsWithoutRef<"dialog">, "open" | "aria-labelledby"> & {
  open: boolean;
  labelledBy: string;
};

export default function Dialog({ open, labelledBy, className, ...props }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (open) {
      dialog.showModal();
      const heading = dialog.ownerDocument.getElementById(labelledBy);
      if (heading && dialog.contains(heading)) heading.focus({ preventScroll: true });
    } else {
      dialog.close();
    }
  }, [open, labelledBy]);

  return (
    <dialog {...props} ref={ref} aria-labelledby={labelledBy}
      className={[s.dialog, className].filter(Boolean).join(" ")} />
  );
}
