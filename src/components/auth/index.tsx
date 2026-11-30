import { FirebaseError } from "firebase/app";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useState } from "react";
import { Button, Typo } from "@/components/ui";
import BrandLogo from "@/components/ui/brand-logo";
import { firebaseAuth } from "@/features/auth/firebase";
import s from "./styles.module.scss";

function loginError(error: unknown) {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
        return "구글 로그인 창을 닫았어요. 다시 시도할 수 있어요.";
      case "auth/popup-blocked":
        return "이 사이트의 팝업을 허용한 뒤 다시 시도해 주세요.";
      case "auth/unauthorized-domain":
        return "이 주소에서 구글 로그인을 사용하려면 Firebase에서 도메인을 등록해야 해요.";
    }
  }
  return "구글 로그인에 실패했어요. 다시 시도해 주세요.";
}

export default function LoginModal({ checking }: { checking: boolean }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function signIn() {
    if (!firebaseAuth) return;
    setPending(true);
    setMessage("");
    try {
      await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
    } catch (error) {
      setMessage(loginError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={s.container} aria-labelledby="login-title">
      <h1 id="login-title" className={s.title}><BrandLogo /></h1>
      <Button type="button" size="large" variant="secondary" fullWidth className={s.google_button}
        disabled={!firebaseAuth || checking} pending={pending}
        leadingIcon={<img src="/google.svg" alt="" width="20" height="20" />} onClick={signIn}>
        구글로 시작하기
      </Button>
      {message && <Typo as="p" variant="subtext" role="alert">{message}</Typo>}
      {!firebaseAuth && <Typo as="p" variant="subtext" role="status">구글 로그인 설정이 필요해요.</Typo>}
    </section>
  );
}
