import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Bindings } from "./types";
import { authRoutes } from "./routes/auth";
import { quizRoutes } from "./routes/quiz";
import { uploadRoutes } from "./routes/upload";
import { historyRoutes } from "./routes/history";
import { testPrepRoutes } from "./routes/testPrep";

const app = new Hono<{ Bindings: Bindings }>();

app.use("*", cors({
  origin: ["http://localhost:5173", "https://ai-fukushu-web.pages.dev"],
  allowMethods: ["GET", "POST", "PATCH", "DELETE"],
  allowHeaders: ["Content-Type", "Authorization"],
}));

app.get("/api/health", (c) => c.json({ status: "ok" }));

app.route("/api/auth", authRoutes);
app.route("/api/quiz", quizRoutes);
app.route("/api/upload", uploadRoutes);
app.route("/api/history", historyRoutes);
app.route("/api/test-prep", testPrepRoutes);

export default app;
