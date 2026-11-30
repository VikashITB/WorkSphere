import { Router } from "express";
import { authenticate } from "./auth.js";
import { pool } from "./db.js";
import { requireRole } from "./rbac.js";

export const auditLogRouter = Router();
auditLogRouter.use(authenticate, requireRole("platform_admin", "owner", "auditor"));
auditLogRouter.get("/", async (_request, response, next) => {
  try {
    const user = response.locals.user as { orgId: string };
    const result = await pool.query("SELECT * FROM audit_logs WHERE org_id = $1 ORDER BY created_at DESC", [user.orgId]);
    return response.json({ data: result.rows });
  } catch (error) { return next(error); }
});
