import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useQuizStore } from "@/store/quizStore";
import { apiFetch } from "@/lib/api";
import type { Question, Answer } from "@/types";
import QuestionCard from "@/components/quiz/QuestionCard";
import AnswerCard from "@/components/quiz/AnswerCard";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";

type Phase = "loading" | "question" | "answer";

export default function QuizPage() {
  const navigate = useNavigate();
  const store = useQuizStore();
  const { setup, sessionId } = store;

  const [phase, setPhase] = useState<Phase>("loading");
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<Answer | null>(null);
  const [resultChoice, setResultChoice] = useState<"correct" | "wrong" | null>(null);
  const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);
  const [questionNumber, setQuestionNumber] = useState(() => store.globalQuestionNumber);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId || !setup) {
      navigate("/setup");
      return;
    }
    generateQuestion(store.globalQuestionNumber);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateQuestion = async (num: number) => {
    if (!sessionId || !setup) return;
    setPhase("loading");
    setError("");
    setCurrentAnswer(null);
    setResultChoice(null);
    try {
      const result = await apiFetch<{ question: Question }>("/api/quiz/generate", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          mode: setup.mode || "basic",
          questionNumber: num,
          totalQuestions: 20,
          previousQuestions,
        }),
      });
      setCurrentQuestion(result.question);
      store.addQuestion(result.question);
      setPreviousQuestions((prev) => [...prev, result.question.text]);
      setPhase("question");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "問題の生成に失敗しました";
      setError(msg);
      toast.error(msg);
      setPhase("question");
    }
  };

  const handleShowAnswer = async () => {
    if (!sessionId || !currentQuestion) return;
    setPhase("loading");
    try {
      const result = await apiFetch<Answer>("/api/quiz/explain", {
        method: "POST",
        body: JSON.stringify({ sessionId, questionText: currentQuestion.text }),
      });
      setCurrentAnswer(result);
      store.addAnswer(result);
      setPhase("answer");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "解説の取得に失敗しました";
      setError(msg);
      toast.error(msg);
      setPhase("answer");
    }
  };

  const handleResultChoice = (choice: "correct" | "wrong") => {
    setResultChoice(choice);
    if (choice === "wrong" && currentAnswer) {
      store.markWrong(currentAnswer.questionId);
      apiFetch("/api/quiz/mark-wrong", {
        method: "PATCH",
        body: JSON.stringify({ questionId: currentAnswer.questionId }),
      }).catch(() => {});
    }
  };

  const handleSimilar = async () => {
    if (!sessionId || !currentQuestion || !currentAnswer) return;
    setPhase("loading");
    const nextNum = questionNumber + 1;
    setQuestionNumber(nextNum);
    store.setGlobalQuestionNumber(nextNum);
    try {
      const result = await apiFetch<{ question: Question }>("/api/quiz/similar", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          originalQuestionText: currentQuestion.text,
          originalAnswer: currentAnswer.answer,
        }),
      });
      setCurrentQuestion(result.question);
      setCurrentAnswer(null);
      setResultChoice(null);
      store.addQuestion(result.question);
      setPreviousQuestions((prev) => [...prev, result.question.text]);
      setPhase("question");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "類似問題の生成に失敗しました";
      toast.error(msg);
      setPhase("answer");
    }
  };

  const handleNextQuestion = () => {
    const nextNum = questionNumber + 1;
    setQuestionNumber(nextNum);
    store.setGlobalQuestionNumber(nextNum);
    generateQuestion(nextNum);
  };

  const handleComplete = async () => {
    // 現在のセッション分のみカウント（複数ページ分を蓄積しているため）
    const sessionAnswers = store.answers.slice(store.sessionAnswerStart);
    const sessionWrongCount = store.wrongQuestionIds.filter((id) =>
      sessionAnswers.some((a) => a.questionId === id)
    ).length;
    const sessionCorrectCount = sessionAnswers.length - sessionWrongCount;
    if (sessionId) {
      await apiFetch("/api/quiz/complete", {
        method: "PATCH",
        body: JSON.stringify({
          sessionId,
          totalQuestions: sessionAnswers.length,
          correctCount: sessionCorrectCount,
        }),
      }).catch(() => {});
    }
  };

  const handleNextPage = async () => {
    await handleComplete();
    // 次のページの最初の問題番号のためにインクリメント
    const nextNum = questionNumber + 1;
    store.setGlobalQuestionNumber(nextNum);
    store.resetForNewPage();
    navigate("/capture");
  };

  const handleFinish = async () => {
    await handleComplete();
    navigate("/summary");
  };

  if (!setup || !sessionId) return null;

  return (
    <div className="flex flex-col gap-4 px-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{setup.subject}（{setup.grade}）</span>
        <span>第{questionNumber}問</span>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</p>
      )}

      {phase === "loading" && (
        <LoadingSpinner message="AIが問題を考えています..." />
      )}

      {phase === "question" && currentQuestion && (
        <>
          <QuestionCard question={currentQuestion} questionNumber={questionNumber} />
          <Button className="h-14 text-base" onClick={handleShowAnswer}>
            答えと解説を見る
          </Button>
        </>
      )}

      {phase === "answer" && currentAnswer && (
        <>
          <AnswerCard answer={currentAnswer} />

          {/* 正解/不正解 選択 */}
          <div className="flex gap-3">
            <button
              onClick={() => handleResultChoice("correct")}
              className={`flex-1 rounded-xl border-2 py-3 text-base font-bold transition-colors ${
                resultChoice === "correct"
                  ? "border-emerald-500 bg-emerald-100 text-emerald-700"
                  : "border-gray-200 bg-white text-gray-600"
              }`}
            >
              ✅ 正解した
            </button>
            <button
              onClick={() => handleResultChoice("wrong")}
              className={`flex-1 rounded-xl border-2 py-3 text-base font-bold transition-colors ${
                resultChoice === "wrong"
                  ? "border-orange-500 bg-orange-100 text-orange-700"
                  : "border-gray-200 bg-white text-gray-600"
              }`}
            >
              ❌ 間違えた
            </button>
          </div>

          {/* アクションボタン（選択後に表示） */}
          {resultChoice && (
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="h-12 justify-start text-left text-base"
                onClick={handleSimilar}
              >
                🔄 もう一度似た問題をやりたい
              </Button>
              <Button
                variant="outline"
                className="h-12 justify-start text-left text-base"
                onClick={handleNextQuestion}
              >
                ➕ さらに別の問題をやる
              </Button>
              <Button
                variant="outline"
                className="h-12 justify-start text-left text-base"
                onClick={handleNextPage}
              >
                📷 別のページ/部分をやる
              </Button>
              <Button
                className="h-12 text-base"
                onClick={handleFinish}
              >
                🏁 今日の復習はこれで終わり
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
