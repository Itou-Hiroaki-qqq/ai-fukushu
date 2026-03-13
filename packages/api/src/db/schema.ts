import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const studySessions = sqliteTable("study_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  subject: text("subject").notNull(),
  grade: text("grade").notNull(),
  mode: text("mode").notNull(),
  imageKeys: text("image_keys").notNull(),
  pageDescription: text("page_description").notNull(),
  totalQuestions: integer("total_questions").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  analysisData: text("analysis_data"),
  textbookVolume: text("textbook_volume"),
  pageFrom: integer("page_from"),
  pageTo: integer("page_to"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const questions = sqliteTable("questions", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull().references(() => studySessions.id),
  questionText: text("question_text").notNull(),
  answerText: text("answer_text").notNull(),
  questionOrder: integer("question_order").notNull(),
  isWrong: integer("is_wrong", { mode: "boolean" }).notNull().default(false),
  retryCount: integer("retry_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
