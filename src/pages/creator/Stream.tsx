import { Button, LiveStream } from "@/components";
import { StreamDetails } from "@/features/stream/components";
import { LiveChat } from "@/features/comments/components";
import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { PLAYBACK_URL } from "@/config/env";

type LiveStreamResponse = {
  data: {
    playbackId?: string;
  } | null;
};

const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000;

export default function Stream() {
  const [liveStreamUrl, setLiveStreamUrl] = useState<string>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLive, setIsLive] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  // Refs let us inspect the current session/token without re-creating the
  // polling callback every time state changes.
  const currentPlaybackIdRef = useRef<string | null>(null);
  const currentUrlRef = useRef<string | undefined>(undefined);

  const clearLiveState = useCallback(() => {
    currentPlaybackIdRef.current = null;
    currentUrlRef.current = undefined;
    setIsLive(false);
    setLiveStreamUrl(undefined);
  }, []);

  const checkLiveStatus = useCallback(async () => {
    try {
      const { data } = await api.get<LiveStreamResponse>("/stream/me/live");
      const stream = data?.data;

      if (!stream?.playbackId) {
        clearLiveState();
        return;
      }

      const currentUrl = currentUrlRef.current;
      const sameSession = currentPlaybackIdRef.current === stream.playbackId;

      let expiresAt = 0;
      if (currentUrl) {
        try {
          expiresAt = Number(new URL(currentUrl).searchParams.get("expires"));
        } catch {
          expiresAt = 0;
        }
      }

      const tokenStillFresh =
        sameSession &&
        currentUrl &&
        Number.isFinite(expiresAt) &&
        expiresAt - Date.now() > TOKEN_REFRESH_MARGIN_MS;

      // Reuse the existing token for the same session. Fetching a new token
      // on every 10s poll would change the URL and restart the HLS player.
      if (tokenStillFresh) {
        setIsLive(true);
        return;
      }

      const tokenResponse = await api.get<{
        data?: { token?: string; expires?: number };
      }>(`/stream/${stream.playbackId}/token`);

      const { token, expires } = tokenResponse.data?.data ?? {};

      if (!token || !expires) {
        clearLiveState();
        return;
      }

      const url = `${PLAYBACK_URL}/hls/${stream.playbackId}/index.m3u8?token=${token}&expires=${expires}`;

      currentPlaybackIdRef.current = stream.playbackId;
      currentUrlRef.current = url;
      setLiveStreamUrl(url);
      setIsLive(true);
    } catch {
      clearLiveState();
    } finally {
      setIsChecking(false);
    }
  }, [clearLiveState]);

  useEffect(() => {
    checkLiveStatus();
    const interval = setInterval(checkLiveStatus, 10_000);
    return () => clearInterval(interval);
  }, [checkLiveStatus]);

  return (
    <main className="p-4 w-full">
      <div className="w-full grid grid-cols-[1fr_20rem] gap-4 relative">
        <div className="w-full flex items-center justify-start gap-4 flex-col">
          <div className="w-full flex items-center justify-start gap-4 flex-col relative aspect-[16/10] max-w-[862px] mx-auto">
            {isLive && liveStreamUrl && (
              <LiveStream ref={videoRef} streamUrl={liveStreamUrl} />
            )}

            {!isLive && (
              <div className="absolute top-0 left-0 w-full aspect-[16/10] border border-bor bg-sur rounded-lg flex items-center justify-center overflow-hidden max-w-[862px] flex-col gap-4">
                <p className="text-2xl">You're not live</p>
                <p className="text-center text-text-sec max-w-sm">
                  Start streaming from OBS using the server URL and stream key
                  in Settings. This page checks automatically every 10 seconds.
                </p>
                <Button
                  btnType="primary"
                  className="w-fit"
                  disabled={isChecking}
                  onClick={checkLiveStatus}
                >
                  {isChecking ? "Checking..." : "Check status"}
                </Button>
              </div>
            )}
          </div>

          <StreamDetails />
        </div>

        <LiveChat />
      </div>
    </main>
  );
}
