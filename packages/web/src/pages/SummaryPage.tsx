import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuizStore } from "@/store/quizStore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SummaryPage() {
  const navigate = useNavigate();
  const { setup, answers, wrongQuestionIds, reset, startNewSession } = useQuizStore();

  const totalQuestions = answers.length;
  const correctCount = totalQuestions - wrongQuestionIds.length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  useEffect(() => {
    if (!setup) {
      navigate("/home");
    }
  }, [setup, navigate]);

  if (!setup) return null;

  const getMessage = () => {
    if (percentage === 100) return "パーフェクト！すごいね！";
    if (percentage >= 80) return "よくできました！";
    if (percentage >= 60) return "がんばったね！";
    return "次はもっとできるよ！";
  };

  const handleNewSession = () => {
    startNewSession();
    navigate("/capture");
  };

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <div className="text-center">
        <p className="text-4xl">🎉</p>
        <h2 className="mt-2 font-display text-2xl font-bold">
          おつかれさまでした！
        </h2>
        <p className="mt-1 text-lg font-medium text-(--color-app-primary)">
          {getMessage()}
        </p>
      </div>

      {/* 正答率の円 */}
      <Card>
        <CardContent className="flex flex-col items-center gap-4 pt-6">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke={percentage >= 80 ? "#34D399" : percentage >= 60 ? "#FB923C" : "#f87171"}
                strokeWidth="10"
                strokeDasharray={`${percentage * 2.51} 251`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-3xl font-bold">{percentage}%</p>
            </div>
          </div>

          <div className="flex gap-8 text-center">
            <div>
              <p className="text-2xl font-bold text-emerald-600">{correctCount}</p>
              <p className="text-xs text-muted-foreground">正解</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-orange-500">{wrongQuestionIds.length}</p>
              <p className="text-xs text-muted-foreground">不正解</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{totalQuestions}</p>
              <p className="text-xs text-muted-foreground">問題数</p>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            {setup.subject}（{setup.grade}）
          </p>
        </CardContent>
      </Card>

      {/* アクション */}
      <div className="flex flex-col gap-3">
        <Button className="h-14 text-base" onClick={handleNewSession}>
          もう一度復習する
        </Button>
        <Button
          variant="outline"
          className="h-14 text-base"
          onClick={() => navigate("/history/register")}
        >
          学習履歴（がくしゅうりれき）に登録する
        </Button>
        <Button variant="ghost" onClick={() => { reset(); navigate("/home"); }}>
          ホームに戻る
        </Button>
      </div>
    </div>
  );
}
