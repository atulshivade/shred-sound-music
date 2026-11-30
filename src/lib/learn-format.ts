/** DB-free helper, safe to import from client components. */

const YOUTUBE_ID = /youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/;

/** Larger still for the lesson player where the demo artwork has one. */
export function playerPoster(l: { thumbnailUrl: string | null; videoUrl: string }): string | null {
  if (l.thumbnailUrl === "/learn/twinkle.jpg") return "/learn/twinkle-player.jpg";
  return lessonThumbnail(l);
}

/** Stored thumbnail, or the YouTube still for an embed link. */
export function lessonThumbnail(l: { thumbnailUrl: string | null; videoUrl: string }): string | null {
  if (l.thumbnailUrl) return l.thumbnailUrl;
  const id = l.videoUrl.match(YOUTUBE_ID)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null;
}
