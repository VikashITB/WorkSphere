import type { RequestHandler } from "express";

export function requireRole(...roles: string[]): RequestHandler {
  return (_request, response, next) => {
    const user = response.locals.user as { role?: string };
    if (!user.role || !roles.includes(user.role)) return response.status(403).json({ error: { code: "FORBIDDEN", message: "You do not have permission to access this resource.", requestId: response.locals.requestId } });
    next();
  };
}
