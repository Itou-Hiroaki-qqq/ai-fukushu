import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { SUBJECTS } from "@/lib/constants";
import type { StudySession } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);

  const limit = 10;

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
      });
      if (selectedSubject) params.set("subject", selectedSubject);

      const result = await apiFetch<{
        sessions: StudySession[];
        total: number;
      }>(`/api/history?${params}`);

      setSessions(result.sessions);
      setTotal(result.total);
    } catch {
      toast.error("履歴の読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  }, [selectedSubject, offset]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleSubjectFilter = (subject: string) => {
    setSelectedSubject(subject === selectedSubject ? "" : subject);
    setOffset(0);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  };

  const formatPageRange = (session: StudySession) => {
    if (session.pageFrom == null || session.pageTo == null) return null;
    const vol = session.textbookVolume ? `${session.textbookVolume} ` : "";
    return `教科書 ${vol}${session.pageFrom} 〜 ${session.pageTo}ページ`;
  };

  return (
    <div className="flex flex-col gap-4 px-4">
      <h2 className="text-center text-lg font-bold">学習履歴</h2>

      {/* 教科フィルター */}
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <Badge
            key={s.value}
            variant={selectedSubject === s.value ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => handleSubjectFilter(s.value)}
          >
            {s.label}
          </Badge>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="flex flex-col gap-3 pt-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          学習履歴がありません
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {sessions.map((session) => {
              const percentage =
                session.totalQuestions > 0
                  ? Math.round(
                      (session.correctCount / session.totalQuestions) * 100
                    )
                  : 0;

              return (
                <Card key={session.id}>
                  <CardContent className="flex flex-col gap-2 pt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{session.subject}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {session.grade}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(session.createdAt)}
                      </span>
                    </div>

                    {formatPageRange(session) && (
                      <p className="text-sm font-medium">
                        {formatPageRange(session)}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-medium text-emerald-600">
                        正解 {session.correctCount}/{session.totalQuestions}
                      </span>
                      <span
                        className={`font-bold ${
                          percentage >= 80
                            ? "text-emerald-600"
                            : percentage >= 60
                              ? "text-orange-500"
                              : "text-red-500"
                        }`}
                      >
                        {percentage}%
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* ページネーション */}
          {total > limit && (
            <div className="flex justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - limit))}
              >
                前へ
              </Button>
              <span className="flex items-center text-xs text-muted-foreground">
                {offset + 1}-{Math.min(offset + limit, total)} / {total}件
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={offset + limit >= total}
                onClick={() => setOffset(offset + limit)}
              >
                次へ
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
