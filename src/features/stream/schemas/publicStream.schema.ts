import { z } from "zod";

export const PublicCreatorSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string().nullable(),
  profilePicture: z.string().nullable(),
});

export const PublicStreamSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string().nullable(),
  tags: z.array(z.string()),
  isLive: z.boolean(),
  startedAt: z.coerce.date().nullable(),
  endedAt: z.coerce.date().nullable(),
  scheduledFor: z.coerce.date().nullable(),
  vodUrl: z.string().nullable(),
  playbackId: z.string(),
  viewers: z.number(),
  user: z.string().nullable(),
  creator: PublicCreatorSchema.nullish(),
});

export const StreamPaginationSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
  hasMore: z.boolean(),
});

export const StreamListSchema = z.object({
  streams: z.array(PublicStreamSchema),
  pagination: StreamPaginationSchema,
});

export const PlaybackTokenSchema = z.object({
  token: z.string(),
  expires: z.number(),
});

export type PublicCreatorSchemaType = z.infer<typeof PublicCreatorSchema>;
export type PublicStreamSchemaType = z.infer<typeof PublicStreamSchema>;
export type StreamListSchemaType = z.infer<typeof StreamListSchema>;
export type PlaybackTokenSchemaType = z.infer<typeof PlaybackTokenSchema>;
