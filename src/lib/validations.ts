
import { z } from "zod";

export const requestSchema = z.object({
  title: z.string()
    .trim()
    .min(3, "Title must contain at least 3 characters")
    .max(100),

  description: z.string()
    .trim()
    .max(500)
    .optional(),

  skill: z.string()
    .trim()
    .min(2, "Skill is required"),

  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),

  effortHours: z.number()
    .positive("Effort must be greater than zero")
    .max(100),
});
export type RequestInput = z.infer<typeof requestSchema>;


export const agentSchema = z.object({
  name: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100),

  email: z.string()
    .trim()
    .email("Invalid email address"),

  capacityHours: z.number()
    .positive("Capacity must be greater than zero")
    .max(168, "Capacity cannot exceed 168 hours"),

  skills: z.array(
    z.string().trim().min(2).max(50)
  ).min(1, "At least one skill is required")
   .max(20)
   .refine(
     (skills) =>
       new Set(skills.map((s) => s.toLowerCase())).size === skills.length,
     "Duplicate skills are not allowed"
   ),
});

export type AgentInput = z.infer<typeof agentSchema>;



