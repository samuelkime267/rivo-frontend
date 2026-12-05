import { z } from "zod";

export const resetPasswordSchema = z.object({
  email: z.email("Invalid email address").trim().toLowerCase(),
});

export const updatePasswordSchema = z
  .object({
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
    message: "Passwords do not match",
  });

export type ResetPasswordSchemaType = z.infer<typeof resetPasswordSchema>;
export type UpdatePasswordSchemaType = z.infer<typeof updatePasswordSchema>;
