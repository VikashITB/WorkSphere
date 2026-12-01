import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import pino from "pino";
import { Redis } from "ioredis";
import { authRouter } from "./auth.js";
import { projectRouter } from "./projects.js";
import { taskRouter } from "./tasks.js";
import { auditLogRouter } from "./audit-logs.js";
import { pool } from "./db.js";
import { REDIS_URL } from "./config.js";

const logger = pino({ base: undefined, level: process.env.NODE_ENV === "test" ? "silent" : "info" });
const requestId: RequestHandler = (request, response, next) => {
  const id = request.header("x-request-id") ?? crypto.randomUUID();
  response.setHeader("x-request-id", id);
  response.locals.requestId = id;
  logger.info({ requestId: id, method: request.method, path: request.path }, "request");
  next();
};

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  logger.error({ err: error, requestId: response.locals.requestId }, "request failed");
  response.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error.", requestId: response.locals.requestId } });
};

export const app = express();
app.use(express.json());
app.use(requestId);
app.get("/health", (_request, response) => response.json({ status: "ok" }));
app.get("/ready", async (_request, response) => {
  const dependencies: { database: "ok" | "error"; redis: "ok" | "error" } = { database: "error", redis: "error" };
  try {
    await pool.query("SELECT 1");
    dependencies.database = "ok";
  } catch {}

  const check = new Redis(REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
  try {
    await check.connect();
    await check.ping();
    dependencies.redis = "ok";
  } catch {}
  finally {
    await check.quit().catch(() => check.disconnect());
  }

  const ready = dependencies.database === "ok" && dependencies.redis === "ok";
  return response.status(ready ? 200 : 503).json({ status: ready ? "ready" : "not_ready", dependencies });
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/tasks", taskRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/audit-logs", auditLogRouter);
app.use(errorHandler);
