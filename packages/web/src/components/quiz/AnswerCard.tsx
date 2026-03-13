import type { Answer } from "@/types";
import { Card, CardContent } from "@/components/ui/card";

interface AnswerCardProps {
  answer: Answer;
}

export default function AnswerCard({ answer }: AnswerCardProps) {
  return (
    <Card className="border-2 border-emerald-200">
      <CardContent className="flex flex-col gap-4 pt-6">
        <div className="rounded-lg bg-emerald-50 px-4 py-3">
          <p className="text-sm font-medium text-emerald-600">正解</p>
          <p className="text-2xl font-bold text-emerald-700">{answer.answer}</p>
        </div>

        <div>
          <p className="mb-1 text-base font-bold">解説</p>
          <p className="whitespace-pre-wrap text-base leading-relaxed">
            {answer.explanation}
          </p>
        </div>

        {answer.commonMistakes && (
          <div className="rounded-lg bg-orange-50 px-4 py-3">
            <p className="text-sm font-medium text-orange-600">よくある間違い</p>
            <p className="text-base text-orange-700">{answer.commonMistakes}</p>
          </div>
        )}

        {answer.tip && (
          <div className="rounded-lg bg-blue-50 px-4 py-3">
            <p className="text-sm font-medium text-blue-600">覚え方のコツ</p>
            <p className="text-base text-blue-700">{answer.tip}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
