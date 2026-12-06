/**
 * Runtime endpoints.
 *
 * The frontend and backend are deployed separately.
 *
 * In development the frontend (5173), API (2607) and HLS server (8080) run
 * on separate ports, so each URL points at its own local port.
 *
 * In production these default to the *current origin* only as a fallback for
 * a reverse-proxy setup that serves the SPA and API/HLS together. When the
 * SPA is hosted separately (Vercel/Netlify/etc.), set the VITE_* variables at
 * build time to the backend's public URLs:
 *
 *   VITE_BASE_URL     = https://api.example.com/api/v1
 *   VITE_URL_REDIRECT = https://api.example.com
 *   VITE_PLAYBACK_URL = https://api.example.com
 *   VITE_STREAM_URL   = rtmp://api.example.com:1935/live
 */
const isDev = import.meta.env.DEV;

const origin =
  typeof window !== "undefined" ? window.location.origin : "";

const hostname =
  typeof window !== "undefined" ? window.location.hostname : "localhost";

export const BASE_URL = (import.meta.env.VITE_BASE_URL ||
  (isDev ? "http://localhost:2607/api/v1" : "/api/v1")) as string;

export const BACKEND_URL = (import.meta.env.VITE_URL_REDIRECT ||
  (isDev ? "http://localhost:2607" : origin)) as string;

export const STREAM_URL = (import.meta.env.VITE_STREAM_URL ||
  (isDev ? "rtmp://localhost:1935/live" : `rtmp://${hostname}:1935/live`)) as string;

export const PLAYBACK_URL = (import.meta.env.VITE_PLAYBACK_URL ||
  (isDev ? "http://localhost:8080" : origin)) as string;
