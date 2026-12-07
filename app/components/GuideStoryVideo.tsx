"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../lib/analytics";
import type { VideoWork } from "../lib/works";
import styles from "./GuideStoryOffer.module.css";

export function GuideStoryVideo({ work, location }: { work: VideoWork; location: string }) {
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const trackedPlay = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (started) videoRef.current?.focus({ preventScroll: true });
  }, [started]);

  return <div className={styles.media}>
    {started ? <video
      ref={videoRef} tabIndex={0} controls autoPlay playsInline preload="metadata" width={work.width} height={work.height}
      poster={work.posterSrc} aria-label={`${work.title}の完成動画`}
      onPlay={() => {
        if (trackedPlay.current) return;
        trackedPlay.current = true;
        trackEvent("guide_video_play", { page_path: window.location.pathname, cta_location: location, work_id: work.id });
      }}
      onError={() => setFailed(true)}
    ><source src={work.videoSrc} type="video/mp4" onError={() => setFailed(true)} /></video> :
      <button className={styles.playButton} type="button" onClick={() => setStarted(true)} aria-label={`${work.title}の完成動画を再生`}>
        <Image src={work.posterSrc} alt="" fill sizes="(max-width: 640px) 90vw, 880px" />
        <span><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M6 3v14l11-7Z" fill="currentColor" /></svg>完成動画を見る <small>約40秒・音声あり</small></span>
      </button>}
    {failed && <p className={styles.error} role="alert">
      動画を読み込めませんでした。
      {work.instagramUrl && <a href={work.instagramUrl} target="_blank" rel="noopener noreferrer">Instagramで見る ↗</a>}
    </p>}
  </div>;
}
