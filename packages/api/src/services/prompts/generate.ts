export function buildGeneratePrompt(params: {
  subject: string;
  grade: string;
  mode: "basic" | "advanced";
  analysis: string;
  questionNumber: number;
  totalQuestions: number;
  previousQuestions: string[];
  guidelines: string;
}): string {
  const modeDescription = params.mode === "basic"
    ? "教科書の内容をそのまま理解できているか確認する基本的な問題"
    : "理解を応用できるか試す問題（複合問題、文章題、思考力問題など）";

  const languageLevel = getLanguageLevel(params.grade);

  return `あなたは${params.grade}の${params.subject}の先生です。
${languageLevel}

【学習内容】
${params.analysis}

【出題指示】
- モード: ${modeDescription}
- 問題番号: ${params.questionNumber}/${params.totalQuestions}
${params.previousQuestions.length > 0
  ? `- これまでに出した問題（重複しないこと）:\n${params.previousQuestions.map((q, i) => `  ${i + 1}. ${q}`).join("\n")}`
  : ""}

【学習範囲ガイドライン】
${params.guidelines}

【出力形式】
1問だけ出題してください。以下のJSON形式で出力:
{
  "question": "問題文",
  "type": "選択肢 or 記述 or 計算 or 穴埋め",
  "choices": ["選択肢がある場合のみ。4択推奨"],
  "hint": "ヒント（任意、なければnull）"
}`;
}

function getLanguageLevel(grade: string): string {
  if (grade.startsWith("小学1") || grade.startsWith("小学2")) {
    return "小学校低学年の生徒に話すように、かんたんな言葉を使い、漢字にはふりがなをつけてください。";
  } else if (grade.startsWith("小学3") || grade.startsWith("小学4")) {
    return "小学校中学年の生徒に分かるように、平易な言葉を使ってください。難しい漢字にはふりがなをつけてください。";
  } else if (grade.startsWith("小学5") || grade.startsWith("小学6")) {
    return "小学校高学年の生徒に分かるように説明してください。";
  } else {
    return "中学生に適した言葉遣いで出題してください。";
  }
}
