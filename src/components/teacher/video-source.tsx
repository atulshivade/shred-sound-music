"use client";

import { useEffect, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { classifyEmbedUrl, uploadVideoFile, useUploadCapabilities } from "@/lib/video-upload";
import type { VideoProvider } from "@/db/schema";

const MAX_BYTES = 100 * 1024 * 1024;

export type ResolvedVideo = {
  videoProvider: VideoProvider;
  videoUrl: string;
  videoExternalId?: string | null;
  videoDurationSeconds?: number | null;
  thumbnailUrl?: string | null;
};

/** File-or-link video input state, resolved to stored video fields on submit. */
export function useVideoSource() {
  const caps = useUploadCapabilities();
  const uploadsEnabled = caps?.uploadsEnabled ?? true;
  const [useLink, setUseLink] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const linkMode = useLink || !uploadsEnabled;

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function pick(f: File | null) {
    if (f && f.size > MAX_BYTES) {
      toast.error("That video is bigger than 100MB — try a shorter clip or paste a link");
      return;
    }
    setFile(f);
    setDuration(null);
    setPreviewUrl(f ? URL.createObjectURL(f) : null);
  }

  /** Uploads the file (or normalises the link). Returns null after showing an error. */
  async function resolve(title: string): Promise<ResolvedVideo | null> {
    try {
      if (linkMode) {
        if (!link.trim()) {
          toast.error("Paste a YouTube or Vimeo link");
          return null;
        }
        const embed = classifyEmbedUrl(link);
        return { videoProvider: embed.provider, videoUrl: embed.videoUrl };
      }
      if (!file) {
        toast.error("Choose a video first");
        return null;
      }
      setUploading(true);
      const uploaded = await uploadVideoFile(
        file,
        title,
        caps,
        duration != null && Number.isFinite(duration) ? Math.round(duration) : null,
      );
      return {
        videoProvider: uploaded.provider,
        videoUrl: uploaded.videoUrl,
        videoExternalId: uploaded.videoExternalId,
        videoDurationSeconds: uploaded.durationSeconds,
        thumbnailUrl: uploaded.thumbnailUrl,
      };
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
      return null;
    } finally {
      setUploading(false);
    }
  }

  return {
    uploadsEnabled,
    linkMode,
    setUseLink,
    file,
    pick,
    previewUrl,
    setDuration,
    link,
    setLink,
    uploading,
    resolve,
  };
}

export type VideoSource = ReturnType<typeof useVideoSource>;

export function VideoSourceField({ src, id, compact = false }: { src: VideoSource; id: string; compact?: boolean }) {
  const fileInput = useRef<HTMLInputElement | null>(null);

  if (src.linkMode) {
    return (
      <div>
        <label htmlFor={`${id}-link`} className="mb-1.5 block text-sm font-black">
          YouTube or Vimeo link <span className="text-rose-400">*</span>
        </label>
        <input
          id={`${id}-link`}
          type="url"
          inputMode="url"
          placeholder="https://youtu.be/…"
          value={src.link}
          onChange={(e) => src.setLink(e.target.value)}
          className="t-field"
        />
        {src.uploadsEnabled && (
          <button
            type="button"
            onClick={() => src.setUseLink(false)}
            className="mt-2 text-xs font-bold text-fuchsia-300"
          >
            Upload a video file instead
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <input
        ref={fileInput}
        id={`${id}-file`}
        type="file"
        accept="video/mp4,video/quicktime,video/*"
        className="sr-only"
        onChange={(e) => src.pick(e.target.files?.[0] ?? null)}
      />
      {src.previewUrl ? (
        <div className="overflow-hidden rounded-2xl border border-violet-400/25 bg-black">
          <video
            src={src.previewUrl}
            onLoadedMetadata={(e) => src.setDuration(e.currentTarget.duration)}
            controls
            playsInline
            preload="metadata"
            className="aspect-video w-full"
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="w-full bg-white/5 py-2 text-xs font-bold text-fuchsia-200"
          >
            Choose a different video
          </button>
        </div>
      ) : (
        <label
          htmlFor={`${id}-file`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            src.pick(e.dataTransfer.files?.[0] ?? null);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-violet-400/40 bg-violet-500/5 px-4 text-center transition-colors hover:bg-violet-500/10 ${compact ? "py-6" : "py-10"}`}
        >
          <UploadCloud className="h-8 w-8 text-violet-200" />
          <span className="font-black">Upload Video</span>
          <span className="text-xs text-violet-200/70">MP4, MOV up to 100MB · or drag &amp; drop</span>
        </label>
      )}
      <button
        type="button"
        onClick={() => src.setUseLink(true)}
        className="mt-2 text-xs font-bold text-fuchsia-300"
      >
        Or paste a YouTube / Vimeo link
      </button>
    </div>
  );
}
