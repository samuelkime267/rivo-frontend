# Rivo Frontend

React 19 + TypeScript + Vite single-page app for Rivo. It provides the public
homepage, the watch page (live HLS + finished VOD), authentication flows, and
the creator dashboard/stream setup.

The app never receives the private RTMP stream key for playback. It only uses
the public `playbackId` and short-lived signed playback tokens.

The UI shows only data the backend actually has. Live chat and viewer counts
come from the backend's Socket.IO gateway; nothing is mocked or hard-coded.

## Stack

| Concern | Choice |
| --- | --- |
| UI | React 19 + TypeScript |
| Build | Vite 7 |
| Styling | Tailwind CSS 4 + CSS variables in `src/styles/global.css` |
| Routing | React Router 7 |
| Server state | TanStack Query |
| Client state | Zustand (`src/stores/auth.store.ts`) |
| HTTP | Axios (`src/lib/api.ts`) |
| Validation | Zod schemas for every API response |
| Video | `hls.js` with native HLS fallback |
| Realtime | Socket.IO client (live chat + viewer counts) |
| Notifications | Sonner |
| Icons / motion | lucide-react, react-icons, GSAP, Swiper |

## Quick start

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The dev server runs on `http://localhost:5173` and expects:

- API at `http://localhost:2607/api/v1`
- HLS/nginx at `http://localhost:8080`
- RTMP ingest at `rtmp://localhost:1935/live`

Scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) then production build to `dist/` |
| `npm run lint` | ESLint |
| `npm run preview` | Serve the production build locally |

## Environment

`src/config/env.ts` is the single place that resolves endpoints:

| Export | Development | Production fallback |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:2607/api/v1` | `/api/v1` (same origin) |
| `BACKEND_URL` | `http://localhost:2607` | `window.location.origin` |
| `STREAM_URL` | `rtmp://localhost:1935/live` | `rtmp://{hostname}:1935/live` |
| `PLAYBACK_URL` | `http://localhost:8080` | `window.location.origin` |

The frontend is deployed **separately** from the backend. When it is hosted on
its own origin (Vercel, Netlify, S3+CloudFront, …), set these build-time
variables so the app calls the backend instead of its own origin:

- `VITE_BASE_URL` — backend API base, e.g. `https://api.example.com/api/v1`
- `VITE_URL_REDIRECT` — backend origin (OAuth popup), e.g. `https://api.example.com`
- `VITE_PLAYBACK_URL` — backend origin that serves `/hls`, e.g. `https://api.example.com`
- `VITE_STREAM_URL` — RTMP ingest, e.g. `rtmp://api.example.com:1935/live`

The same-origin production fallbacks only apply when a reverse proxy serves the
SPA and the backend under one origin. See
[`../backend/README.md`](../backend/README.md) for the backend image and
[`../backend/DEPLOYMENT.md`](../backend/DEPLOYMENT.md) for deployment.


## Directory layout

```
src/
├── main.tsx                 React root, Router, QueryClient, AuthProvider
├── App.tsx                  Sidebar/Header + route table
├── config/env.ts            Endpoint resolution (dev vs production)
├── pages/                   Route-level screens
│   ├── Homepage.tsx         Live + recent stream discovery
│   ├── Watch.tsx            Live HLS / VOD playback + chat + metadata
│   ├── Notfound.tsx
│   ├── auth/                Login, Register, Forgot/Reset, Verify
│   └── creator/             Dashboard, Stream setup
├── components/              Shared presentational components
│   ├── LiveStream.tsx       hls.js player
│   ├── Header.tsx / Sidebar.tsx / AuthSideImg.tsx
│   ├── Button.tsx / Input.tsx / TextArea.tsx / ErrorText.tsx
│   └── ui/                  Radix-based primitives (button, dialog, …)
├── features/
│   ├── auth/                Auth forms, schemas, mutations
│   ├── comments/            Live chat UI, useLiveChat hook, Socket.IO client
│   ├── stream/              Stream cards, details dialog, queries
│   └── user/                User menu/profile picture
├── data/
│   ├── pages.data.ts        Route table
│   ├── routes.data.ts       Public/auth route guards + redirects
│   ├── routes/              Typed API path builders
│   └── *.data.ts            Static content, sidebar, query keys
├── lib/
│   ├── api.ts               Axios instance (credentials + base URL)
│   └── utils.ts             cn() and small helpers
├── providers/AuthProvider.tsx  Session bootstrap + 401 refresh interceptor
├── stores/auth.store.ts     Zustand auth state
├── schemas/                 Shared response schemas
├── utils/                   AppError, apiHandler, copyText
└── styles/global.css        Tailwind + theme tokens
```

## Routing

Routes are declared in `src/data/pages.data.ts` and rendered by `App.tsx`:

| Path | Page | Access |
| --- | --- | --- |
| `/` | Homepage | Public |
| `/watch/:playbackId` | Watch | Public |
| `/auth/login` | Login | Anonymous |
| `/auth/register` | Register | Anonymous |
| `/auth/forgot-password` | Forgot password | Anonymous |
| `/auth/verify-email` | Email verification | Logged in |
| `/auth/reset-password/:token` | Reset password | Anonymous |
| `/creator/dashboard` | Dashboard | Logged in |
| `/creator/stream` | Stream setup | Logged in |
| `*` | Not found | Public |

`AuthProvider` enforces access:

- On mount it calls `POST /auth/refresh-token` to restore a session from the
  HttpOnly refresh cookie.
- If the refresh succeeds, it stores the access token and fetches `/user/me`.
- A request interceptor attaches `Authorization: Bearer <accessToken>`.
- A response interceptor catches `401 "User not authenticated"`, refreshes once,
  retries the original request, and otherwise clears the token.
- Unauthenticated visitors are redirected from creator routes to `/auth/login`;
  authenticated users are redirected away from auth pages.

## API layer

`src/lib/api.ts` is a single Axios instance with
`baseURL = BASE_URL` and `withCredentials: true` (needed for the refresh
cookie).

Requests use two layers:

1. **Path builders** in `src/data/routes/` (for example
   `STREAM_BY_PLAYBACK_ID(playbackId)`).
2. **Feature services** in `src/features/*/services` that call `apiHandler`.

`apiHandler` validates the whole response with Zod:

```ts
export const getStreamByPlaybackIdRequest = async (playbackId: string) =>
  apiHandler(PublicStreamSchema, () =>
    api.get(STREAM_BY_PLAYBACK_ID(playbackId)),
  );
```

If the payload does not match the schema, the UI gets an `AppError` instead of
silently rendering malformed data. API errors are normalised to `AppError` with
a `statusCode` and a kind (`api`, `network`, `validation`, `unknown`).

TanStack Query hooks live in `src/features/*/utils`, for example
`useLiveStreams`, `useRecentStreams`, `useStreamByPlaybackId`, and
`usePlaybackToken`. Query keys are centralised in `src/data/queryKeys.data.ts`.

## Playback flow

### Live

1. `Watch.tsx` loads public metadata with `useStreamByPlaybackId(playbackId)`.
2. If `isLive` is true it requests a token with `usePlaybackToken`.
3. It builds:
   `/hls/{playbackId}/index.m3u8?token=…&expires=…`
   using `PLAYBACK_URL`.
4. `LiveStream` gives that URL to `hls.js` (or the native `<video>` on Safari).
5. HLS segments are relative URLs. `LiveStream`'s `xhrSetup` appends the
   `token`/`expires` query string to every playlist and segment request, so the
   signature survives beyond the first manifest request.
6. If the stream ends while watching, the detail query refetches every 10s; the
   page stops requesting tokens and waits for `vodUrl` to appear. Viewer count
   and chat update over Socket.IO; the watch page shows the player, stream
   metadata, the real live/VOD state, and the chat panel.

### VOD

When the stream has ended, `Watch.tsx` plays `stream.vodUrl` directly. The VOD
playlist already contains absolute segment URLs, so no token handling is
needed. The playlist is hosted by the configured storage provider (Cloudinary
by default).

### Player recovery

`LiveStream` distinguishes fatal HLS errors:

- network errors → `hls.startLoad()`
- media errors → `hls.recoverMediaError()`
- anything else → destroy the instance

Autoplay rejections are ignored; the native controls remain available.

## Live chat and viewer counts

Chat and viewer counts are real: the UI does not contain mock messages or
hard-coded counts.

- `src/features/comments/services/liveChat.ts` creates a typed Socket.IO client
  at `BACKEND_URL`, passing a stable per-browser `viewerId` (stored in
  `localStorage`) and the current access token in the handshake auth.
- `src/features/comments/hooks/useLiveChat.ts` owns the lifecycle:
  1. connects and emits `stream:join` for the current `playbackId`,
  2. reads recent history with `chat:history` (latest 100),
  3. appends `chat:message` broadcasts, deduplicating by message id,
  4. updates `viewers:update`, `stream:ended`, and `auth:update`,
  5. sends with `chat:send`, and on `UNAUTHORIZED` refreshes the access token,
     re-authenticates once, and retries the message.
- `LiveChat` renders the message list, timestamps, connection state, and the
  live viewer count in the panel header. Signed-out visitors can read chat but
  must sign in to send; an ended stream keeps its history in read-only mode.
- `Watch.tsx` places the chat panel beside the player. `pages/creator/Stream.tsx`
  passes the creator's active `playbackId` once the stream is live, so the
  creator sees the same chat room.

## Auth flows

- **Register / login** return an access token and set the refresh cookie. The
  token is kept in memory (Zustand), not localStorage.
- **Refresh** happens on page load and on a `401`, and rotates the cookie.
- **Logout** revokes the refresh token server-side and clears local state.
- **Google OAuth** opens `GOOGLE_AUTH`; the backend callback redirects back to
  the app, and the normal refresh bootstrap establishes the session.
- **Email verification** and **password reset** use OTP/token links produced by
  the backend mailer.

Because the refresh cookie is `HttpOnly`, JavaScript cannot read it. That is why
the app always bootstraps with `POST /auth/refresh-token` rather than reading a
stored token.

## Styling conventions

- Tailwind utility classes are used directly in components.
- Theme tokens such as `bg-sur`, `text-text-sec`, `border-bor`, and `text-pri`
  are defined in `src/styles/global.css`.
- Reusable primitives live in `src/components` and `src/components/ui`.
- Use the `cn()` helper from `src/lib/utils.ts` for conditional classes.
- Forms combine React Hook Form, Zod resolvers, and the shared `Input` /
  `ErrorText` components.

## Adding a feature

1. Add a path builder in `src/data/routes/`.
2. Add a Zod response schema in `src/features/<feature>/schemas/`.
3. Add a service that wraps the request in `apiHandler`.
4. Add a TanStack Query hook in `src/features/<feature>/utils/`.
5. Add the page/component and register any new route in
   `src/data/pages.data.ts`.
6. If the route is public, add it to `publicRoutes` in
   `src/data/routes.data.ts`; otherwise `AuthProvider` will protect it.

## Production build

```bash
npm run build   # outputs dist/
```

Deploy `dist/` to any static host. Because the backend is deployed separately,
provide the backend URLs at build time (see
[Environment](#environment)), for example:

```bash
# .env.production (or CI environment variables)
VITE_BASE_URL=https://api.example.com/api/v1
VITE_URL_REDIRECT=https://api.example.com
VITE_PLAYBACK_URL=https://api.example.com
VITE_STREAM_URL=rtmp://api.example.com:1935/live
npm run build
```

The backend must allow this origin in `CORS_ORIGINS` (and, when it is on a
different registrable domain, use `COOKIE_SAMESITE=none` + HTTPS so the refresh
cookie is sent).

For local production testing without a static host:

```bash
npm run build
npm run preview
```

Note that `vite preview` does not proxy the API or HLS; use the dev server or
point the `VITE_*` variables at a running backend for a full end-to-end test.

## Related docs

- [`../README.md`](../README.md) — project overview and local setup
- [`../backend/README.md`](../backend/README.md) — API, auth, storage, VOD
- [`../backend/DEPLOYMENT.md`](../backend/DEPLOYMENT.md) — backend Docker image
