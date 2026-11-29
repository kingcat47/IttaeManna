import { createBrowserRouter } from "react-router-dom";

import { Home, LoginPage, OperatorDashboard } from "@/pages";
import { RootLayout } from "@/components/layout";

const Router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/auth/login", element: <LoginPage /> },
      { path: "/operator", element: <OperatorDashboard /> },
    ],
  },
]);

export default Router;
