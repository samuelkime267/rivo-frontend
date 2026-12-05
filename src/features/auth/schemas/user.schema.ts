import { ObjectIdSchema } from "@/schemas/objectId.schema";
import { z } from "zod";

/**
 * Public user shape returned by the API.
 * The backend never sends password hashes, stream keys, or auth tokens.
 */
export const UserSchema = z.object({
  id: ObjectIdSchema,
  name: z.string().min(1),
  username: z.string().nullable().optional(),
  email: z.email(),
  profilePicture: z.string().nullable().optional(),
  authProvider: z.enum(["local", "google"]).default("local"),
  isEmailVerified: z.boolean().default(false),
  createdAt: z.coerce.date().optional(),
});

export const PublicUserSchema = UserSchema;

export type UserSchemaType = z.infer<typeof UserSchema>;
export type PublicUserSchemaType = z.infer<typeof PublicUserSchema>;
