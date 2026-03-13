import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useQuizStore } from "@/store/quizStore";
import { apiFetch } from "@/lib/api";
import CameraCapture from "@/components/camera/CameraCapture";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { Button } from "@/components/ui/button";

export default function CapturePage() {
  const navigate = useNavigate();
  const { setup, setSetup, setSessionId, setAnalysis, setPhase } = useQuizStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!setup) {
    navigate("/setup");
    return null;
  }

  const handleReAnalyze = async (imageKeys: string[]) => {
    if (!setup) return;
    setLoading(true);
    setError("");
    try {
      const analyzeResult = await apiFetch<{
        sessionId: string;
        analysis: {
          unitName: string;
          keyConcepts: string[];
          formulas: string[];
          exampleProblems: string[];
          difficultyNotes: string;
          summary: string;
        };
      }>("/api/quiz/analyze", {
        method: "POST",
        body: JSON.stringify({
          imageKeys,
          subject: setup.subject,
          grade: setup.grade,
        }),
      });
      setSessionId(analyzeResult.sessionId);
      setAnalysis(analyzeResult.analysis);
      setPhase("quiz");
      navigate("/quiz");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "エラーが発生しました";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (setup?.imageKeys && setup.imageKeys.length > 0) {
      handleReAnalyze(setup.imageKeys);
    }
  }, []); // マウント時に一度だけ

  const handleImagesReady = async (files: File[]) => {
    setLoading(true);
    setError("");
    try {
      // 1. 画像アップロード
      const formData = new FormData();
      for (const file of files) {
        formData.append("image", file);
      }
      const uploadResult = await apiFetch<{ keys: string[] }>("/api/upload/image", {
        method: "POST",
        body: formData,
      });

      setSetup({ ...setup, imageKeys: uploadResult.keys });

      // 2. 画像解析
      const analyzeResult = await apiFetch<{
        sessionId: string;
        analysis: {
          unitName: string;
          keyConcepts: string[];
          formulas: string[];
          exampleProblems: string[];
          difficultyNotes: string;
          summary: string;
        };
      }>("/api/quiz/analyze", {
        method: "POST",
        body: JSON.stringify({
          imageKeys: uploadResult.keys,
          subject: setup.subject,
          grade: setup.grade,
        }),
      });

      setSessionId(analyzeResult.sessionId);
      setAnalysis(analyzeResult.analysis);
      setPhase("quiz");
      navigate("/quiz");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "エラーが発生しました";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="px-4 py-8">
        <LoadingSpinner message="AIが画像を分析しています..." />
        <p className="mt-2 text-center text-xs text-muted-foreground">
          少し時間がかかることがあります
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 px-4">
      <div>
        <h2 className="text-center text-lg font-bold">復習したいページを撮影しよう</h2>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          {setup.subject}（{setup.grade}）・{setup.mode === "basic" ? "基本" : "応用"}モード
        </p>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</p>
      )}

      <p className="text-center text-sm text-muted-foreground">
        復習したいページを１ページまるごと撮影するか、<br />
        復習したい部分を撮影してください
      </p>
      <CameraCapture onImagesReady={handleImagesReady} />

      <Button variant="outline" onClick={() => navigate("/setup")}>
        ← 教科選択に戻る
      </Button>
    </div>
  );
}
