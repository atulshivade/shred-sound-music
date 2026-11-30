"use client";

import { useState } from "react";
import { VideoPlayer } from "@/components/video-player";
import type { VideoProvider } from "@/db/schema";
import { PLAYER_W, unit } from "@/lib/learn-units";


const YOUTUBE_EMBED_ID = /youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/;
const u = unit(PLAYER_W);

/** The lesson player's video: still first, the real player on tap. */
export function LessonVideo({
  provider,
  url,
  poster,
  duration,
}: {
  provider: VideoProvider;
  url: string;
  poster: string | null;
  duration: string | null;
}) {
  const [playing, setPlaying] = useState(false);
  const frame = "relative w-full overflow-hidden bg-black";
  const style = { height: u(143), borderRadius: u(9) };

  if (playing) {
    return (
      <div className={frame} style={style}>
        <VideoPlayer provider={provider} url={url} poster={poster} autoPlay className="absolute inset-0 h-full w-full bg-black object-contain" />
      </div>
    );
  }

  const youtubeId = url.match(YOUTUBE_EMBED_ID)?.[1];
  const still = poster ?? (youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : null);

  return (
    <div className={`${frame} bg-gradient-to-br from-violet-700 to-indigo-900`} style={style}>
      {still && (
        // eslint-disable-next-line @next/next/no-img-element -- thumbnail hosts vary per provider
        <img src={still} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <button type="button" onClick={() => setPlaying(true)} aria-label="Play video" className="group absolute inset-0 grid place-items-center">
        <span className="grid place-items-center rounded-full bg-black/35 backdrop-blur-[2px] transition-transform group-hover:scale-110" style={{ width: u(40), height: u(40), boxShadow: "0 0 0 1px rgba(255,255,255,.8)", translate: `${u(6)} ${u(-4.6)}` }}
        >
          <span
            className="h-0 w-0 border-y-transparent border-l-white"
            style={{ marginLeft: u(3), borderTopWidth: u(8), borderBottomWidth: u(8), borderLeftWidth: u(12), borderStyle: "solid" }}
          />
        </span>
      </button>
      {duration && (
        <span
          className="pointer-events-none absolute bg-[#15131c] text-center font-bold"
          style={{ right: u(3), bottom: u(1.5), height: u(18), minWidth: u(37), padding: `0 ${u(5)}`, borderRadius: u(6), fontSize: u(10), lineHeight: u(18) }}
        >
          {duration}
        </span>
      )}
    </div>
  );
}
