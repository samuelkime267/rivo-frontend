import { z } from "zod";

export const RegisterSchema = z
  .object({
    name: z
      .string("Name is required")
      .trim()
      .min(3, "Name is required")
      .max(80, "Name must be at most 80 characters long"),
    username: z
      .string("Username is required")
      .trim()
      .toLowerCase()
      .min(3, "Username must be at least 3 characters long")
      .max(30, "Username must be at most 30 characters long")
      .regex(
        /^[a-z0-9_]+$/,
        "Username may only contain lowercase letters, numbers and underscores",
      ),
    email: z.email("Invalid email address").trim().toLowerCase(),
    password: z
      .string("Password is required")
      .min(8, "Password must be at least 8 characters long")
      .max(128, "Password must be at most 128 characters long")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[0-9]/, "Password must contain at least one number")
      .regex(
        /[^A-Za-z0-9]/,
        "Password must contain at least one special character",
      ),
    confirmPassword: z
      .string("Please confirm your password")
      .min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type RegisterSchemaType = z.infer<typeof RegisterSchema>;
