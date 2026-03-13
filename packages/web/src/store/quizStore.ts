import { create } from "zustand";
import type { Question, Answer, AnalysisResult, QuizSetup } from "@/types";

interface QuizStore {
  setup: QuizSetup | null;
  sessionId: string | null;
  analysis: AnalysisResult | null;
  currentQuestionIndex: number;
  globalQuestionNumber: number;
  sessionAnswerStart: number;
  questions: Question[];
  answers: Answer[];
  wrongQuestionIds: string[];
  phase: "setup" | "capture" | "quiz" | "answer" | "similar" | "summary" | "review";
  setSetup: (setup: QuizSetup) => void;
  setSessionId: (id: string) => void;
  setAnalysis: (analysis: AnalysisResult) => void;
  addQuestion: (q: Question) => void;
  addAnswer: (a: Answer) => void;
  markWrong: (questionId: string) => void;
  setPhase: (phase: QuizStore["phase"]) => void;
  setGlobalQuestionNumber: (n: number) => void;
  nextQuestion: () => void;
  reset: () => void;
  partialReset: () => void;
  resetForNewPage: () => void;
  startNewSession: () => void;
}

export const useQuizStore = create<QuizStore>((set) => ({
  setup: null,
  sessionId: null,
  analysis: null,
  currentQuestionIndex: 0,
  globalQuestionNumber: 1,
  sessionAnswerStart: 0,
  questions: [],
  answers: [],
  wrongQuestionIds: [],
  phase: "setup",

  setSetup: (setup) => set({ setup }),
  setSessionId: (id) => set({ sessionId: id }),
  setAnalysis: (analysis) => set({ analysis }),
  addQuestion: (q) => set((s) => ({ questions: [...s.questions, q] })),
  addAnswer: (a) => set((s) => ({ answers: [...s.answers, a] })),
  markWrong: (questionId) => set((s) => ({ wrongQuestionIds: [...s.wrongQuestionIds, questionId] })),
  setPhase: (phase) => set({ phase }),
  setGlobalQuestionNumber: (n) => set({ globalQuestionNumber: n }),
  nextQuestion: () => set((s) => ({ currentQuestionIndex: s.currentQuestionIndex + 1 })),
  reset: () => set({
    setup: null,
    sessionId: null,
    analysis: null,
    currentQuestionIndex: 0,
    globalQuestionNumber: 1,
    sessionAnswerStart: 0,
    questions: [],
    answers: [],
    wrongQuestionIds: [],
    phase: "setup",
  }),
  partialReset: () => set((_s) => ({
    sessionId: null,
    analysis: null,
    currentQuestionIndex: 0,
    questions: [],
    answers: [],
    wrongQuestionIds: [],
    sessionAnswerStart: 0,
    phase: "capture" as const,
    // setup は保持（imageKeys含む）、globalQuestionNumber も保持
  })),
  // 結果画面から「もう一度復習する」: 教科・学年は保持、他はすべてリセット
  startNewSession: () => set((s) => ({
    setup: s.setup ? { ...s.setup, imageKeys: [] } : null,
    sessionId: null,
    analysis: null,
    currentQuestionIndex: 0,
    globalQuestionNumber: 1,
    sessionAnswerStart: 0,
    questions: [],
    answers: [],
    wrongQuestionIds: [],
    phase: "capture" as const,
  })),
  resetForNewPage: () => set((s) => ({
    setup: s.setup ? { ...s.setup, imageKeys: [] } : null,
    sessionId: null,
    analysis: null,
    currentQuestionIndex: 0,
    // globalQuestionNumber は保持（同一教科・学年での通算問題数を継続）
    // answers/wrongQuestionIds は保持（最終結果に全問題を表示するため）
    sessionAnswerStart: s.answers.length, // 次のページのセッション開始位置
    questions: [],
    phase: "capture" as const,
  })),
}));
