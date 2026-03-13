import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuizStore } from "@/store/quizStore";
import { SUBJECTS } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";

const SUBJECT_COLORS: Record<string, string> = {
  "算数": "bg-blue-100 text-blue-700 border-blue-300",
  "数学": "bg-blue-100 text-blue-700 border-blue-300",
  "英語": "bg-purple-100 text-purple-700 border-purple-300",
  "国語": "bg-red-100 text-red-700 border-red-300",
  "理科": "bg-green-100 text-green-700 border-green-300",
  "社会": "bg-orange-100 text-orange-700 border-orange-300",
};

export default function SetupPage() {
  const navigate = useNavigate();
  const { setSetup, reset } = useQuizStore();
  const [step, setStep] = useState<"subject" | "grade">("subject");
  const [selectedSubject, setSelectedSubject] = useState("");

  const availableGrades = SUBJECTS.find((s) => s.value === selectedSubject)?.grades || [];

  const handleSubjectSelect = (subject: string) => {
    setSelectedSubject(subject);
    setStep("grade");
  };

  const handleGradeSelect = (grade: string) => {
    reset();
    setSetup({ subject: selectedSubject, grade, mode: "basic", imageKeys: [] });
    navigate("/capture");
  };

  return (
    <div className="flex flex-col gap-6 px-4">
      {step === "subject" && (
        <>
          <h2 className="text-center text-lg font-bold">教科を選んでね</h2>
          <div className="grid grid-cols-2 gap-3">
            {SUBJECTS.map((subject) => (
              <Card
                key={subject.value}
                className={`cursor-pointer border-2 transition-transform hover:scale-105 active:scale-95 ${SUBJECT_COLORS[subject.value] || ""}`}
                onClick={() => handleSubjectSelect(subject.value)}
              >
                <CardContent className="flex items-center justify-center py-6">
                  <span className="text-lg font-bold">{subject.label}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {step === "grade" && (
        <>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStep("subject")}
              className="text-sm text-(--color-app-primary) underline"
            >
              ← 戻る
            </button>
            <h2 className="flex-1 text-center text-lg font-bold">
              {selectedSubject} - 学年を選んでね
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {availableGrades.map((grade) => (
              <Card
                key={grade}
                className="cursor-pointer border-2 transition-transform hover:scale-105 active:scale-95"
                onClick={() => handleGradeSelect(grade)}
              >
                <CardContent className="flex items-center justify-center py-4">
                  <span className="text-sm font-bold">{grade}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}


    </div>
  );
}
