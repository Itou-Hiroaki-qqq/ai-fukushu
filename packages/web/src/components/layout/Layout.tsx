import { Outlet } from "react-router-dom";
import Header from "./Header";
import MobileNav from "./MobileNav";

export default function Layout() {
  return (
    <div className="min-h-screen bg-(--color-app-bg)">
      <Header />
      <main className="mx-auto max-w-160 pb-20 pt-4">
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
