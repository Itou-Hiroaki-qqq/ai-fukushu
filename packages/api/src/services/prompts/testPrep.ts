export function buildTestPrepPrompt(params: {
  grade: string;
  subject: string;
  mode: "basic" | "advanced";
  textbookVolume: string | null;
  pageFrom: number;
  pageTo: number;
  pageDescriptions: string[];
  analysisEntries: Array<{
    unitName: string;
    keyConcepts: string[];
    formulas: string[];
    exampleProblems: string[];
    difficultyNotes: string;
  }>;
  wrongQuestions: string[];
  questionCount: number;
  guidelines: string;
}): string {
  const volLabel = params.textbookVolume ? `（${params.textbookVolume}）` : "";

  // analysisEntriesがある場合、具体的な学習内容を展開
  let learningContent = "";
  if (params.analysisEntries.length > 0) {
    const entries = params.analysisEntries.map((a, i) => {
      const parts = [`${i + 1}. 単元: ${a.unitName}`];
      if (a.keyConcepts.length > 0) parts.push(`   重要概念: ${a.keyConcepts.join("、")}`);
      if (a.formulas.length > 0) parts.push(`   公式・やり方: ${a.formulas.join("、")}`);
      if (a.exampleProblems.length > 0) parts.push(`   例題: ${a.exampleProblems.join("、")}`);
      if (a.difficultyNotes) parts.push(`   注意点: ${a.difficultyNotes}`);
      return parts.join("\n");
    }).join("\n");
    learningContent = `\n【この範囲で学習した具体的な内容】\n${entries}\n\n重要: 上記の単元・概念の範囲内からのみ出題してください。上記に含まれない単元の問題は出題しないでください。\n`;
  } else if (params.pageDescriptions.length > 0) {
    learningContent = `\n【過去の学習内容（参考）】\n${params.pageDescriptions.map((desc, i) => `${i + 1}. ${desc}`).join("\n")}\n`;
  }

  return `あなたは${params.grade}の${params.subject}の先生です。
生徒がテスト対策として、教科書${volLabel}の${params.pageFrom}〜${params.pageTo}ページの範囲を復習します。
${learningContent}
【過去に間違えた問題】
${params.wrongQuestions.length > 0
  ? params.wrongQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")
  : "なし"}

【出題指示】
- モード: ${params.mode === "basic" ? "基本問題（基本的な理解を確認する問題）" : "応用問題（応用的な理解を確認する問題）"}
- 出題数: ${params.questionCount}問
- 上記の学習内容に含まれる単元・概念からのみ出題してください
- 過去に間違えた分野がある場合、そこを重点的に含めてください
- 基本モードでは教科書の内容に沿った基本問題を出題してください
- 応用モードではその範囲の知識を応用した発展的な問題を出題してください

【学習範囲ガイドライン】
${params.guidelines}

以下のJSON形式で出力（配列）:
[
  {
    "question": "問題文",
    "type": "選択肢 or 記述 or 計算 or 穴埋め",
    "choices": ["選択肢がある場合のみ"],
    "hint": "ヒント（任意、なければnull）"
  }
]`;
}
