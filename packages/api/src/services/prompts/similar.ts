export function buildSimilarPrompt(params: {
  grade: string;
  subject: string;
  originalQuestion: string;
  originalAnswer: string;
  guidelines: string;
}): string {
  return `以下の問題を生徒が間違えました。定着のために類似問題を1問出題してください。

【元の問題】
${params.originalQuestion}

【元の正解】
${params.originalAnswer}

【教科の特性に応じた指示】
- 算数/数学/理科(計算系): 数値やパラメータを変えた同タイプの問題を作成してください
- 暗記系(社会の用語, 理科の用語, 英単語等): 同じ知識を問う別の問い方をするか、同じ問題を出してください
- 国語/英語(読解系): 同じスキルを問う別の短い問題を作成してください

同じ難易度を維持してください。${params.grade}の生徒向けです。

【学習範囲ガイドライン】
${params.guidelines}

以下のJSON形式で出力:
{
  "question": "問題文",
  "type": "選択肢 or 記述 or 計算 or 穴埋め",
  "choices": ["選択肢がある場合のみ"],
  "hint": "ヒント（任意、なければnull）"
}`;
}
