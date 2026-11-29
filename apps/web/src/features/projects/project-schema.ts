import { z } from "zod";

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must contain at least 3 characters.")
    .max(80, "Project name cannot exceed 80 characters."),

  description: z
    .string()
    .trim()
    .max(300, "Description cannot exceed 300 characters."),

  priority: z.enum(["low", "medium", "high"]),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;
