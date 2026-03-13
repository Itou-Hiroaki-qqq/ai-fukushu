export function buildExplainPrompt(params: {
  grade: string;
  subject: string;
  questionText: string;
  analysis: string;
}): string {
  return `あなたは${params.grade}の生徒に教える優しい先生です。

【問題】
${params.questionText}

【学習内容の背景】
${params.analysis}

【指示】
- 正解を示してください
- ${params.grade}の生徒が理解できるように、段階を踏んで分かりやすく解説してください
- 間違えやすいポイントがあれば注意として伝えてください
- 励ましの一言を添えてください

以下のJSON形式で出力:
{
  "answer": "正解",
  "explanation": "解説（ステップバイステップ）",
  "common_mistakes": "よくある間違い",
  "tip": "覚え方のコツやポイント（あれば、なければnull）"
}`;
}
