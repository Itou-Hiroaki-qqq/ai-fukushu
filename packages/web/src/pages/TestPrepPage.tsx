import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { SUBJECTS } from "@/lib/constants";
import type { Question } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import QuestionCard from "@/components/quiz/QuestionCard";
import AnswerCard from "@/components/quiz/AnswerCard";
import ProgressBar from "@/components/quiz/ProgressBar";
import type { Answer } from "@/types";

type Phase = "setup" | "loading" | "quiz" | "answer" | "complete";

export default function TestPrepPage() {
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>("setup");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [mode, setMode] = useState<"basic" | "advanced">("basic");
  const [textbookVolume, setTextbookVolume] = useState<"上" | "下" | null>(null);
  const [pageFrom, setPageFrom] = useState("");
  const [pageTo, setPageTo] = useState("");
  const [questionCount, setQuestionCount] = useState(10);
  const [error, setError] = useState("");

  const [sessionId, setSessionId] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState<Answer | null>(null);
  const [results, setResults] = useState<{ correct: number; wrong: number }>({ correct: 0, wrong: 0 });

  const availableGrades = SUBJECTS.find((s) => s.value === subject)?.grades || [];

  const handleGenerate = async () => {
    const from = parseInt(pageFrom, 10);
    const to = parseInt(pageTo, 10);

    if (!subject || !grade) {
      setError("教科と学年を選択してください");
      return;
    }
    if (!pageFrom || !pageTo || isNaN(from) || isNaN(to)) {
      setError("ページ範囲を入力してください");
      return;
    }
    if (from > to) {
      setError("開始ページは終了ページ以下にしてください");
      return;
    }

    setPhase("loading");
    setError("");
    try {
      const result = await apiFetch<{
        sessionId: string;
        questions: Question[];
      }>("/api/test-prep/generate", {
        method: "POST",
        body: JSON.stringify({
          subject,
          grade,
          mode,
          textbookVolume,
          pageFrom: from,
          pageTo: to,
          questionCount,
        }),
      });
      setSessionId(result.sessionId);
      setQuestions(result.questions);
      setCurrentIndex(0);
      setPhase("quiz");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "生成に失敗しました";
      setError(msg);
      toast.error(msg);
      setPhase("setup");
    }
  };

  const handleShowAnswer = async () => {
    if (!sessionId || !questions[currentIndex]) return;
    setPhase("loading");
    try {
      const result = await apiFetch<Answer>("/api/quiz/explain", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          questionText: questions[currentIndex].text,
        }),
      });
      setCurrentAnswer(result);
      setPhase("answer");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "解説の取得に失敗しました";
      setError(msg);
      toast.error(msg);
      setPhase("answer");
    }
  };

  const handleNext = (isWrong: boolean) => {
    if (isWrong) {
      setResults((r) => ({ ...r, wrong: r.wrong + 1 }));
      if (currentAnswer) {
        apiFetch("/api/quiz/mark-wrong", {
          method: "PATCH",
          body: JSON.stringify({ questionId: currentAnswer.questionId }),
        }).catch(() => {});
      }
    } else {
      setResults((r) => ({ ...r, correct: r.correct + 1 }));
    }

    if (currentIndex + 1 >= questions.length) {
      const finalCorrect = isWrong ? results.correct : results.correct + 1;
      apiFetch("/api/quiz/complete", {
        method: "PATCH",
        body: JSON.stringify({
          sessionId,
          totalQuestions: questions.length,
          correctCount: finalCorrect,
        }),
      }).catch(() => {});
      setPhase("complete");
    } else {
      setCurrentIndex((i) => i + 1);
      setCurrentAnswer(null);
      setPhase("quiz");
    }
  };

  if (phase === "setup") {
    return (
      <div className="flex flex-col gap-5 px-4">
        <h2 className="text-center text-lg font-bold">テスト対策</h2>
        <p className="text-center text-sm text-muted-foreground">
          教科書のページ範囲を指定して出題します
        </p>

        {error && (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</p>
        )}

        {/* 教科選択 */}
        <div className="flex flex-col gap-2">
          <Label>教科</Label>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => (
              <Badge
                key={s.value}
                variant={subject === s.value ? "default" : "outline"}
                className="cursor-pointer py-1.5 text-sm"
                onClick={() => { setSubject(s.value); setGrade(""); }}
              >
                {s.label}
              </Badge>
            ))}
          </div>
        </div>

        {/* 学年選択 */}
        {subject && (
          <div className="flex flex-col gap-2">
            <Label>学年</Label>
            <div className="flex flex-wrap gap-2">
              {availableGrades.map((g) => (
                <Badge
                  key={g}
                  variant={grade === g ? "default" : "outline"}
                  className="cursor-pointer py-1.5 text-sm"
                  onClick={() => setGrade(g)}
                >
                  {g}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* 教科書 上下巻 */}
        <div className="flex flex-col gap-2">
          <Label>教科書の上・下（分かれていない場合は選ばなくてOK）</Label>
          <div className="flex gap-3">
            <Badge
              variant={textbookVolume === "上" ? "default" : "outline"}
              className="cursor-pointer px-4 py-1.5 text-sm"
              onClick={() => setTextbookVolume(textbookVolume === "上" ? null : "上")}
            >
              上
            </Badge>
            <Badge
              variant={textbookVolume === "下" ? "default" : "outline"}
              className="cursor-pointer px-4 py-1.5 text-sm"
              onClick={() => setTextbookVolume(textbookVolume === "下" ? null : "下")}
            >
              下
            </Badge>
          </div>
        </div>

        {/* ページ範囲 */}
        <div className="flex flex-col gap-2">
          <Label>教科書のページ範囲</Label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              placeholder="開始"
              value={pageFrom}
              onChange={(e) => setPageFrom(e.target.value)}
              className="w-24 text-center"
            />
            <span className="text-sm text-muted-foreground">〜</span>
            <Input
              type="number"
              min={1}
              placeholder="終了"
              value={pageTo}
              onChange={(e) => setPageTo(e.target.value)}
              className="w-24 text-center"
            />
            <span className="text-sm text-muted-foreground">ページ</span>
          </div>
        </div>

        {/* モード */}
        <div className="flex flex-col gap-2">
          <Label>モード</Label>
          <div className="flex gap-3">
            <Badge
              variant={mode === "basic" ? "default" : "outline"}
              className="cursor-pointer py-1.5 text-sm"
              onClick={() => setMode("basic")}
            >
              基本
            </Badge>
            <Badge
              variant={mode === "advanced" ? "default" : "outline"}
              className="cursor-pointer py-1.5 text-sm"
              onClick={() => setMode("advanced")}
            >
              応用
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {mode === "basic"
              ? "基本的な理解を確認する問題が出題されます"
              : "応用的な理解を確認する問題が出題されます"}
          </p>
        </div>

        {/* 問題数 */}
        <div className="flex flex-col gap-1">
          <Label>問題数（5〜20）</Label>
          <Input
            type="number"
            min={5}
            max={20}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
          />
        </div>

        <Button
          className="h-14 text-base"
          onClick={handleGenerate}
          disabled={!subject || !grade || !pageFrom || !pageTo}
        >
          テスト対策を始める
        </Button>
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className="px-4 py-8">
        <LoadingSpinner message="AIがテスト対策問題を作成中..." />
      </div>
    );
  }

  if (phase === "complete") {
    const total = questions.length;
    const correct = results.correct;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

    return (
      <div className="flex flex-col gap-6 px-4 py-4">
        <div className="text-center">
          <p className="text-4xl">🎯</p>
          <h2 className="mt-2 font-display text-2xl font-bold">テスト対策完了！</h2>
          <p className="mt-2 text-lg">
            正答率: <span className="font-bold text-(--color-app-primary)">{percentage}%</span>
            （{correct}/{total}問）
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button className="h-12" onClick={() => { setPhase("setup"); setQuestions([]); setResults({ correct: 0, wrong: 0 }); }}>
            もう一度テスト対策する
          </Button>
          <Button variant="ghost" onClick={() => navigate("/home")}>
            ホームに戻る
          </Button>
        </div>
      </div>
    );
  }

  // quiz / answer phase
  return (
    <div className="flex flex-col gap-4 px-4">
      <ProgressBar current={currentIndex + 1} total={questions.length} />

      {phase === "quiz" && questions[currentIndex] && (
        <>
          <QuestionCard question={questions[currentIndex]} questionNumber={currentIndex + 1} />
          <Button className="h-14 text-base" onClick={handleShowAnswer}>
            答えと解説を見る
          </Button>
        </>
      )}

      {phase === "answer" && currentAnswer && (
        <>
          <AnswerCard answer={currentAnswer} />
          <div className="flex gap-3">
            <Button
              className="h-12 flex-1 bg-emerald-600 hover:bg-emerald-700"
              onClick={() => handleNext(false)}
            >
              正解した！
            </Button>
            <Button
              variant="outline"
              className="h-12 flex-1 border-orange-400 text-orange-600 hover:bg-orange-50"
              onClick={() => handleNext(true)}
            >
              間違えた
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
