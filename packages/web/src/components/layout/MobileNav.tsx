import { useNavigate, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { path: "/home", label: "ホーム" },
  { path: "/history", label: "履歴" },
  { path: "/test-prep", label: "テスト対策" },
];

export default function MobileNav() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-white">
      <div className="mx-auto flex max-w-160 justify-around">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={`flex-1 py-3 text-center text-xs font-medium transition-colors ${
              location.pathname === item.path
                ? "text-(--color-app-primary)"
                : "text-(--color-app-text-muted)"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
