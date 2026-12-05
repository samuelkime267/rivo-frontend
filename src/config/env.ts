export const BASE_URL = (import.meta.env.VITE_BASE_URL ||
  "http://localhost:2607/api/v1") as string;

export const BACKEND_URL = (import.meta.env.VITE_URL_REDIRECT ||
  "http://localhost:2607") as string;

export const STREAM_URL = (import.meta.env.VITE_STREAM_URL ||
  "rtmp://localhost:1935/live") as string;

export const PLAYBACK_URL = (import.meta.env.VITE_PLAYBACK_URL ||
  "http://localhost:8080") as string;
