import { createSearchParams, Navigate, useLocation } from "react-router-dom";
import LoginModal from "@/components/auth";
import { Authlayout } from "@/components/layout";
import { useAuthUser } from "@/features/auth/firebase";

export default function LoginPage() {
  const user = useAuthUser();
  const { state } = useLocation();

  if (user) {
    const search = createSearchParams();
    if (typeof state?.availabilityCategory === "string") search.set("category", state.availabilityCategory);
    return <Navigate to={{ pathname: "/", search: search.toString() }} replace state={state} />;
  }

  return (
    <Authlayout>
      <LoginModal checking={user === undefined} />
    </Authlayout>
  );
}
