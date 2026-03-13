export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
}

export interface QuizSetup {
  subject: string;
  grade: string;
  mode: "basic" | "advanced";
  imageKeys: string[];
}

export interface Question {
  text: string;
  type: "選択肢" | "記述" | "計算" | "穴埋め";
  choices?: string[];
  hint?: string;
}

export interface Answer {
  questionId: string;
  answer: string;
  explanation: string;
  commonMistakes: string;
  tip?: string;
}

export interface QuizState {
  setup: QuizSetup | null;
  sessionId: string | null;
  analysis: AnalysisResult | null;
  currentQuestionIndex: number;
  questions: Question[];
  answers: Answer[];
  wrongQuestionIds: string[];
  phase: "setup" | "capture" | "quiz" | "answer" | "similar" | "summary" | "review";
}

export interface AnalysisResult {
  unitName: string;
  keyConcepts: string[];
  formulas: string[];
  exampleProblems: string[];
  difficultyNotes: string;
  summary: string;
}

export interface StudySession {
  id: string;
  subject: string;
  grade: string;
  mode: string;
  pageDescription: string;
  totalQuestions: number;
  correctCount: number;
  textbookVolume: string | null;
  pageFrom: number | null;
  pageTo: number | null;
  createdAt: string;
}
