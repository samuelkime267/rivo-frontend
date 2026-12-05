export const STREAM_DEFAULT_INFO = "/stream/default-info";
export const STREAM_LIVE = "/streams/live";
export const STREAM_RECENT = "/streams/recent";
export const STREAM_BY_PLAYBACK_ID = (playbackId: string) =>
  `/streams/${encodeURIComponent(playbackId)}`;
export const STREAM_PLAYBACK_TOKEN = (playbackId: string) =>
  `/stream/${encodeURIComponent(playbackId)}/token`;
