export function buildAnalyzePrompt(subject: string, grade: string, guidelines: string): string {
  return `あなたは${grade}の${subject}を教える優秀な先生です。

以下の画像は${grade}の${subject}の教科書またはドリルのページです。

【指示】
この画像に含まれている学習内容を詳しく分析してください。

【この学年の学習範囲ガイドライン】
${guidelines}

以下のJSON形式で出力してください:
{
  "unit_name": "単元名",
  "key_concepts": ["概念1", "概念2"],
  "formulas": ["公式があれば"],
  "example_problems": ["例題の概要があれば"],
  "difficulty_notes": "特記事項",
  "summary": "このページの学習内容を2〜3文で要約"
}`;
}
