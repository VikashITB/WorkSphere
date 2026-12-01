import crypto from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db.js";

const accessSecret = process.env.JWT_ACCESS_SECRET ?? "replace-with-a-local-development-secret";
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

function signAccessToken(userId: string, orgId: string, role: string): string {
  return jwt.sign({ sub: userId, orgId, role }, accessSecret, { expiresIn: "15m" });
}

function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function issueRefreshToken(): string {
  return crypto.randomBytes(48).toString("base64url");
}

export const authRouter = Router();
authRouter.post("/login", async (request, response, next) => {
  try {
    const input = loginSchema.parse(request.body);
    const result = await pool.query("SELECT u.id, u.password_hash, u.platform_role, m.org_id, m.role FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.email = $1 LIMIT 1", [input.email]);
    const user = result.rows[0] as { id: string; password_hash: string; platform_role: string; org_id: string; role: string } | undefined;
    if (!user || !(await argon2.verify(user.password_hash, input.password))) return response.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password.", requestId: response.locals.requestId } });
    const refresh = issueRefreshToken();
    const familyId = crypto.randomUUID();
    await pool.query("INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at) VALUES ($1, $2, $3, now() + interval '30 days')", [user.id, hashRefreshToken(refresh), familyId]);
    return response.json({ accessToken: signAccessToken(user.id, user.org_id, user.platform_role === "platform_admin" ? "platform_admin" : user.role), refreshToken: refresh });
  } catch (error) {
    return next(error);
  }
});

const refreshSchema = z.object({ refreshToken: z.string().min(20) });
authRouter.post("/refresh", async (request, response, next) => {
  const client = await pool.connect();
  try {
    const { refreshToken } = refreshSchema.parse(request.body);
    await client.query("BEGIN");
    const result = await client.query("SELECT rt.id, rt.user_id, rt.family_id, rt.expires_at, rt.revoked_at, u.platform_role, m.org_id, m.role FROM refresh_tokens rt JOIN users u ON u.id = rt.user_id JOIN memberships m ON m.user_id = rt.user_id WHERE rt.token_hash = $1 FOR UPDATE", [hashRefreshToken(refreshToken)]);
    const token = result.rows[0] as { id: string; user_id: string; family_id: string; expires_at: Date; revoked_at: Date | null; platform_role: string; org_id: string; role: string } | undefined;
    if (!token || token.revoked_at || token.expires_at < new Date()) {
      if (token?.family_id) await client.query("UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1", [token.family_id]);
      await client.query("COMMIT");
      return response.status(401).json({ error: { code: "INVALID_REFRESH_TOKEN", message: "Refresh token is invalid or expired.", requestId: response.locals.requestId } });
    }
    const replacement = issueRefreshToken();
    await client.query("UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1", [token.id]);
    await client.query("INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at) VALUES ($1, $2, $3, now() + interval '30 days')", [token.user_id, hashRefreshToken(replacement), token.family_id]);
    await client.query("COMMIT");
    return response.json({ accessToken: signAccessToken(token.user_id, token.org_id, token.platform_role === "platform_admin" ? "platform_admin" : token.role), refreshToken: replacement });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

authRouter.post("/logout", async (request, response, next) => {
  try {
    const input = refreshSchema.safeParse(request.body);
    if (!input.success) return response.status(400).json({ error: { code: "VALIDATION_ERROR", message: "A refresh token is required.", requestId: response.locals.requestId } });
    await pool.query("WITH target AS (SELECT family_id FROM refresh_tokens WHERE token_hash = $1) UPDATE refresh_tokens r SET revoked_at = COALESCE(r.revoked_at, now()) FROM target t WHERE r.family_id = t.family_id", [hashRefreshToken(input.data.refreshToken)]);
    return response.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export const authenticate: RequestHandler = (request, response, next) => {
  const value = request.header("authorization");
  if (!value?.startsWith("Bearer ")) return response.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required.", requestId: response.locals.requestId } });
  try {
    const decoded = jwt.verify(value.slice(7), accessSecret);
    if (typeof decoded === "string" || !decoded.sub) return response.status(401).json({ error: { code: "INVALID_ACCESS_TOKEN", message: "Access token is invalid or expired.", requestId: response.locals.requestId } });
    response.locals.user = { ...decoded, id: decoded.sub };
    next();
  } catch {
    return response.status(401).json({ error: { code: "INVALID_ACCESS_TOKEN", message: "Access token is invalid or expired.", requestId: response.locals.requestId } });
  }
};
