import Typo from "../typo";
import s from "./styles.module.scss";

export default function BrandLogo() {
  return (
    <Typo variant="display" className={s.wordmark}><span className={s.accent}>이때</span>만나</Typo>
  );
}
