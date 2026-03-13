import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { Card, CardContent } from "@/components/ui/card";

const MENU_ITEMS = [
  {
    title: "復習を始める",
    description: "教科書やドリルを撮影して復習しよう",
    path: "/setup",
    color: "from-indigo-500 to-indigo-700",
    icon: "📚",
  },
  {
    title: "学習履歴",
    description: "これまでの学習記録を確認",
    path: "/history",
    color: "from-emerald-500 to-emerald-700",
    icon: "📊",
  },
  {
    title: "テスト対策",
    description: "過去の学習範囲からまとめて出題",
    path: "/test-prep",
    color: "from-orange-400 to-orange-600",
    icon: "🎯",
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  return (
    <div className="flex flex-col gap-6 px-4">
      <div className="pt-4 text-center">
        <h2 className="font-display text-2xl font-bold text-(--color-app-primary)">
          AIで復習くん
        </h2>
        {user && (
          <p className="mt-1 text-sm text-(--color-app-text-muted)">
            {user.displayName}さん、こんにちは！
          </p>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {MENU_ITEMS.map((item) => (
          <Card
            key={item.path}
            className="cursor-pointer overflow-hidden transition-transform hover:scale-[1.02] active:scale-[0.98]"
            onClick={() => navigate(item.path)}
          >
            <CardContent className="p-0">
              <div className={`bg-linear-to-r ${item.color} px-5 py-6 text-white`}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{item.icon}</span>
                  <div>
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    <p className="text-sm text-white/80">{item.description}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
