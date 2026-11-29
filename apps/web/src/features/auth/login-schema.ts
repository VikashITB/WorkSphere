import { z } from "zod";

export const loginSchema = z.object({
  role: z.enum([
    "platform_admin",
    "organization_owner",
    "project_manager",
    "team_member",
  ]),
});

export type LoginInput = z.infer<typeof loginSchema>;
