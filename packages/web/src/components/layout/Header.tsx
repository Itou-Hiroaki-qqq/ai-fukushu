import { useAuthStore } from "@/store/authStore";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Header() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-160 items-center justify-between px-4">
        <h1
          className="cursor-pointer font-display text-lg font-bold text-(--color-app-primary)"
          onClick={() => navigate("/home")}
        >
          AIで復習くん
        </h1>
        {isAuthenticated && (
          <div className="flex items-center gap-2">
            {user && (
              <span className="text-xs text-(--color-app-text-muted)">
                {user.displayName}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              ログアウト
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
