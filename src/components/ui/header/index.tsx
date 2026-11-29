import { Home, LayoutGrid, ListVideo, ShoppingCart } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui";
import HeaderItem from "@/components/ui/header/header-item";

import s from "./styles.module.scss";

interface HeaderProps {
  brand?: ReactNode;
  navigation?: ReactNode;
  action?: ReactNode;
}

export default function Header({ brand, navigation, action }: HeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <header className={s.header}>
      <div className={s.header_content}>
        <div className={s.right}>
          <Link to="/" className={s.logoLink}>
            {brand ?? <img
              className={s.logo}
              src="/partiz.svg"
              alt="logo"
              width="77"
              height="22"
            />}
          </Link>
          {navigation !== undefined ? navigation : <nav className={s.items} aria-label="주요 메뉴">
            <HeaderItem
              text={"홈"}
              icon={Home}
              href={"/"}
              isActive={pathname === "/"}
            />
            <HeaderItem
              text={"서비스"}
              icon={ShoppingCart}
              href={"/service"}
              isActive={pathname.startsWith("/service")}
            />
            <HeaderItem
              text={"컨텐츠"}
              icon={ListVideo}
              href={"/my-contents"}
              isActive={pathname.startsWith("/my-contents")}
            />
            <HeaderItem
              text={"내 구독"}
              icon={LayoutGrid}
              href={"/subscription"}
              isActive={pathname.startsWith("/subscription")}
            />
          </nav>}
        </div>          
          {action !== undefined ? action : <Button size="medium" variant="primary" onClick={() => navigate("/auth/login")}>
            로그인
          </Button>}
      </div>
    </header>
  );
}
