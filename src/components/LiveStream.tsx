import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import Hls from "hls.js";

interface LiveStreamProps {
  streamUrl: string;
}

const LiveStream = forwardRef<HTMLVideoElement, LiveStreamProps>(
  ({ streamUrl }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useImperativeHandle(ref, () => videoRef.current as HTMLVideoElement);

    useEffect(() => {
      const video = videoRef.current;
      if (!video || !streamUrl) return;

      const searchParams = new URL(streamUrl).searchParams;
      const token = searchParams.get("token");
      const expires = searchParams.get("expires");

      if (Hls.isSupported()) {
        const hls = new Hls({
          // HLS segments are relative URLs, so the query string on the
          // playlist is not automatically forwarded. Add it to every
          // segment/playlist request.
          xhrSetup: (xhr, url) => {
            if (!token || !expires) return;
            if (url.includes("token=")) return;

            const separator = url.includes("?") ? "&" : "?";
            xhr.open(
              "GET",
              `${url}${separator}token=${token}&expires=${expires}`,
              true,
            );
          },
        });

        hls.loadSource(streamUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {
            // Autoplay can be blocked; the controls remain usable.
          });
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            hls.destroy();
          }
        });

        return () => {
          hls.destroy();
        };
      }

      // Native HLS (Safari/iOS)
      video.src = streamUrl;
      video.play().catch(() => {
        // Autoplay can be blocked; the controls remain usable.
      });

      return () => {
        video.removeAttribute("src");
        video.load();
      };
    }, [streamUrl]);

    return (
      <div className="w-full aspect-[16/10] border border-bor bg-sur rounded-lg flex items-center justify-center overflow-hidden max-w-[862px]">
        <video
          ref={videoRef}
          controls
          autoPlay
          muted
          playsInline
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    );
  },
);

LiveStream.displayName = "LiveStream";

export default LiveStream;
