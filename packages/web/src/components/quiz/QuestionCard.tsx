import type { Question } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
}

export default function QuestionCard({ question, questionNumber }: QuestionCardProps) {
  return (
    <Card className="border-2">
      <CardContent className="flex flex-col gap-4 pt-6">
        <div className="flex items-center gap-2">
          <Badge variant="outline">第{questionNumber}問</Badge>
          <Badge variant="secondary">{question.type}</Badge>
        </div>

        <p className="whitespace-pre-wrap text-xl leading-relaxed font-medium">{question.text}</p>

        {question.choices && question.choices.length > 0 && (
          <div className="flex flex-col gap-2">
            {question.choices.map((choice, i) => (
              <div
                key={i}
                className="rounded-lg border-2 bg-white px-4 py-3 text-base"
              >
                <span className="mr-2 font-bold text-(--color-app-primary)">
                  {String.fromCharCode(65 + i)}.
                </span>
                {choice}
              </div>
            ))}
          </div>
        )}

        {question.hint && (
          <p className="rounded-md bg-yellow-50 px-3 py-2 text-base text-yellow-700">
            💡 ヒント: {question.hint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
