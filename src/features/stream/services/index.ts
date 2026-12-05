import {
  GET_STREAM_KEY,
  STREAM_BY_PLAYBACK_ID,
  STREAM_DEFAULT_INFO,
  STREAM_LIVE,
  STREAM_PLAYBACK_TOKEN,
  STREAM_RECENT,
} from "@/data/routes";
import api from "@/lib/api";
import { apiHandler } from "@/utils/function/apiHandler";
import {
  DefaultStreamInfoSchema,
  PlaybackTokenSchema,
  PublicStreamSchema,
  StreamKeySchema,
  StreamListSchema,
  type DefaultStreamInfoSchemaType,
} from "../schemas";

export const getStreamKeyRequest = async () =>
  apiHandler(StreamKeySchema, () => api.get(GET_STREAM_KEY));

export const getDefaultStreamInfoRequest = async () =>
  apiHandler(DefaultStreamInfoSchema, () => api.get(STREAM_DEFAULT_INFO));

export const updateDefaultStreamInfoRequest = async (
  data: DefaultStreamInfoSchemaType,
) =>
  apiHandler(DefaultStreamInfoSchema, () => api.put(STREAM_DEFAULT_INFO, data));

export const createDefaultStreamInfoRequest = async (
  data: DefaultStreamInfoSchemaType,
) =>
  apiHandler(DefaultStreamInfoSchema, () =>
    api.post(STREAM_DEFAULT_INFO, data),
  );

export const getLiveStreamsRequest = async (page = 1, limit = 12) =>
  apiHandler(StreamListSchema, () =>
    api.get(STREAM_LIVE, { params: { page, limit } }),
  );

export const getRecentStreamsRequest = async (page = 1, limit = 12) =>
  apiHandler(StreamListSchema, () =>
    api.get(STREAM_RECENT, { params: { page, limit } }),
  );

export const getStreamByPlaybackIdRequest = async (playbackId: string) =>
  apiHandler(PublicStreamSchema, () =>
    api.get(STREAM_BY_PLAYBACK_ID(playbackId)),
  );

export const getPlaybackTokenRequest = async (playbackId: string) =>
  apiHandler(PlaybackTokenSchema, () =>
    api.get(STREAM_PLAYBACK_TOKEN(playbackId)),
  );
