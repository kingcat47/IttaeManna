import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import BrandLogo from "@/components/ui/brand-logo";
import Button from "@/components/ui/button";
import Header from "@/components/ui/header";
import Typo from "@/components/ui/typo";
import { firebaseAuth, useAuthUser } from "@/features/auth/firebase";

export default function RootLayout() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const referenceDate = new URLSearchParams(search).get("date") ?? "";
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setSigningOut(true);
    setError("");
    try {
      await firebaseAuth?.signOut();
    } catch {
      setError("로그아웃하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSigningOut(false);
    }
  }

  const action = user
    ? <Button type="button" variant="secondary" pending={signingOut} onClick={signOut}>로그아웃</Button>
    : <Button type="button" variant="primary" disabled={user === undefined}
        onClick={() => navigate("/auth/login", { state: { referenceDate } })}>로그인</Button>;

  return (
    <>
      <Header brand={<BrandLogo />} navigation={null} action={pathname.startsWith("/auth/login") ? null : action} />
      {error && <Typo as="p" role="alert">{error}</Typo>}
      <Outlet />
    </>
  );
}
