import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useQuizStore } from "@/store/quizStore";
import { apiFetch } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function HistoryRegisterPage() {
  const navigate = useNavigate();
  const { sessionId, setup, reset } = useQuizStore();

  const [volume, setVolume] = useState<"上" | "下" | null>(null);
  const [pageFrom, setPageFrom] = useState("");
  const [pageTo, setPageTo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!sessionId || !setup) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-8">
        <p className="text-sm text-muted-foreground">
          復習セッションが見つかりません
        </p>
        <Button variant="outline" onClick={() => navigate("/home")}>
          ホームに戻る
        </Button>
      </div>
    );
  }

  const handleSubmit = async () => {
    const from = parseInt(pageFrom, 10);
    const to = parseInt(pageTo, 10);

    if (!pageFrom || !pageTo || isNaN(from) || isNaN(to)) {
      toast.error("ページ番号を入力してください");
      return;
    }
    if (from > to) {
      toast.error("開始ページは終了ページ以下にしてください");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/api/history/register", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          textbookVolume: volume,
          pageFrom: from,
          pageTo: to,
        }),
      });
      toast.success("学習履歴に登録しました！");
      reset();
      navigate("/home");
    } catch {
      toast.error("登録に失敗しました");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 px-4 py-4">
      <h2 className="text-center text-lg font-bold">学習履歴に登録</h2>

      <Card>
        <CardContent className="flex flex-col gap-2 pt-4">
          <p className="text-sm font-medium">
            {setup.subject}（{setup.grade}）
          </p>
        </CardContent>
      </Card>

      {/* 上下巻選択 */}
      <div className="flex flex-col gap-2">
        <Label>教科書の上・下（分かれていない場合は選ばなくてOK）</Label>
        <div className="flex gap-3">
          <Badge
            variant={volume === "上" ? "default" : "outline"}
            className="cursor-pointer px-4 py-1.5 text-sm"
            onClick={() => setVolume(volume === "上" ? null : "上")}
          >
            上
          </Badge>
          <Badge
            variant={volume === "下" ? "default" : "outline"}
            className="cursor-pointer px-4 py-1.5 text-sm"
            onClick={() => setVolume(volume === "下" ? null : "下")}
          >
            下
          </Badge>
        </div>
      </div>

      {/* ページ範囲 */}
      <div className="flex flex-col gap-2">
        <Label>今日復習した教科書のページ</Label>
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
        <p className="text-xs text-muted-foreground">
          ドリルの場合は、当てはまる教科書のページを入力してください
        </p>
      </div>

      <Button
        className="h-14 text-base"
        onClick={handleSubmit}
        disabled={submitting || !pageFrom || !pageTo}
      >
        {submitting ? "登録中..." : "登録する"}
      </Button>

      <Button variant="ghost" onClick={() => navigate("/summary")}>
        戻る
      </Button>
    </div>
  );
}
