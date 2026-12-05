import { useQuery } from "@tanstack/react-query";
import {
  getLiveStreamsRequest,
  getPlaybackTokenRequest,
  getRecentStreamsRequest,
  getStreamByPlaybackIdRequest,
} from "../services";

const LIVE_REFRESH_MS = 15_000;
const RECENT_REFRESH_MS = 60_000;
const DETAIL_REFRESH_MS = 10_000;
// Playback tokens are valid for 4 hours; refresh comfortably before that.
const TOKEN_REFRESH_MS = 3 * 60 * 60 * 1000;

export function useLiveStreams(page = 1, limit = 12) {
  return useQuery({
    queryKey: ["streams", "live", page, limit],
    queryFn: () => getLiveStreamsRequest(page, limit),
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useRecentStreams(page = 1, limit = 8) {
  return useQuery({
    queryKey: ["streams", "recent", page, limit],
    queryFn: () => getRecentStreamsRequest(page, limit),
    refetchInterval: RECENT_REFRESH_MS,
  });
}

export function useStreamByPlaybackId(playbackId: string | undefined) {
  return useQuery({
    queryKey: ["streams", "detail", playbackId],
    queryFn: () => getStreamByPlaybackIdRequest(playbackId as string),
    enabled: Boolean(playbackId),
    refetchInterval: DETAIL_REFRESH_MS,
    retry: 1,
  });
}

export function usePlaybackToken(
  playbackId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["streams", "token", playbackId],
    queryFn: () => getPlaybackTokenRequest(playbackId as string),
    enabled: Boolean(playbackId) && enabled,
    staleTime: 0,
    refetchInterval: TOKEN_REFRESH_MS,
    retry: 1,
  });
}
