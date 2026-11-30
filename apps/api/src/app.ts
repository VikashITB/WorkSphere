import crypto from "node:crypto";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import pino from "pino";
import { z } from "zod";
import { authRouter } from "./auth.js";
import { taskRouter } from "./tasks.js";

const logger = pino({ base: undefined });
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
app.get("/ready", (_request, response) => response.json({ status: "ready", dependencies: { database: "not_checked", redis: "not_checked" } }));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/tasks", taskRouter);
app.get("/api/v1/projects", (_request, response) => response.json({ data: [], meta: { mocked: true } }));
app.post("/api/v1/projects", (request, response) => {
  const result = z.object({ name: z.string().trim().min(3).max(80), description: z.string().trim().max(300).default("") }).safeParse(request.body);
  if (!result.success) return response.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid project payload.", requestId: response.locals.requestId } });
  return response.status(201).json({ data: { id: crypto.randomUUID(), ...result.data }, meta: { persisted: false } });
});
app.use(errorHandler);
