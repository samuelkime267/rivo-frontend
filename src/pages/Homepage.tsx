import { heroData } from "@/data/hero.data";
import { Swiper, SwiperSlide, type SwiperRef } from "swiper/react";
import { Navigation, Pagination, EffectCoverflow } from "swiper/modules";
import { useRef } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { Link } from "react-router-dom";
import { Button } from "@/components";
import { StreamCard } from "@/features/stream/components";
import { useLiveStreams, useRecentStreams } from "@/features/stream/utils";
import { useAuth } from "@/stores";
import { AppError } from "@/utils";

function errorMessage(error: unknown): string {
  return error instanceof AppError
    ? error.message
    : "Could not load streams. Please try again.";
}

function StreamGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="aspect-video animate-pulse rounded-lg border border-bor bg-sur"
        />
      ))}
    </div>
  );
}

export default function Homepage() {
  const swiperRef = useRef<SwiperRef>(null);
  const swiperNext = () => swiperRef.current?.swiper.slideNext();
  const swiperPrev = () => swiperRef.current?.swiper.slidePrev();
  const { isLoggedIn } = useAuth();

  const liveStreams = useLiveStreams(1, 8);
  const recentStreams = useRecentStreams(1, 8);

  return (
    <main className="w-full space-y-8 p-4">
      <section className="relative grid w-full grid-cols-1">
        <Button
          className="absolute left-0 top-1/2 z-2 -translate-y-1/2 p-2"
          onClick={swiperPrev}
        >
          <FaChevronLeft className="size-6" />
        </Button>
        <Button
          onClick={swiperNext}
          className="absolute right-0 top-1/2 z-2 -translate-y-1/2 p-2"
        >
          <FaChevronRight className="size-6" />
        </Button>
        <Swiper
          ref={swiperRef}
          modules={[Navigation, Pagination, EffectCoverflow]}
          slidesPerView={1.2}
          spaceBetween={16}
          className="w-full"
        >
          {heroData.map(({ src }, i) => (
            <SwiperSlide key={i}>
              <div className="w-full overflow-hidden rounded-lg">
                <video src={src} autoPlay loop muted controls />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Live now</h2>
            <p className="text-sm text-text-sec">
              Streams that are happening right now.
            </p>
          </div>
          {liveStreams.data && liveStreams.data.streams.length > 0 && (
            <span className="text-sm text-text-mute">
              {liveStreams.data.pagination.total} live
            </span>
          )}
        </div>

        {liveStreams.isLoading && <StreamGridSkeleton />}

        {liveStreams.isError && (
          <p className="rounded-lg border border-bor bg-sur p-4 text-sm text-text-sec">
            {errorMessage(liveStreams.error)}
          </p>
        )}

        {liveStreams.data && liveStreams.data.streams.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {liveStreams.data.streams.map((stream) => (
              <StreamCard key={stream.id} stream={stream} />
            ))}
          </div>
        )}

        {liveStreams.data && liveStreams.data.streams.length === 0 && (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-bor bg-sur p-6">
            <div>
              <p className="font-medium">No one is live right now.</p>
              <p className="text-sm text-text-sec">
                Start a stream from OBS and it will appear here automatically.
              </p>
            </div>
            <Link to={isLoggedIn ? "/creator/stream" : "/auth/register"}>
              <Button btnType="primary" className="w-fit">
                {isLoggedIn ? "Go live" : "Create an account"}
              </Button>
            </Link>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Recently ended</h2>
          <p className="text-sm text-text-sec">
            Catch up on streams you missed.
          </p>
        </div>

        {recentStreams.isLoading && <StreamGridSkeleton />}

        {recentStreams.isError && (
          <p className="rounded-lg border border-bor bg-sur p-4 text-sm text-text-sec">
            {errorMessage(recentStreams.error)}
          </p>
        )}

        {recentStreams.data && recentStreams.data.streams.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recentStreams.data.streams.map((stream) => (
              <StreamCard key={stream.id} stream={stream} />
            ))}
          </div>
        )}

        {recentStreams.data && recentStreams.data.streams.length === 0 && (
          <div className="rounded-lg border border-bor bg-sur p-6 text-sm text-text-sec">
            No recorded streams yet. Finished streams will show up here once
            their VOD is ready.
          </div>
        )}
      </section>
    </main>
  );
}
