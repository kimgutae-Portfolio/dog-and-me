"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { formatWorkDuration, videoWorks, type VideoWork } from "../lib/works";
import styles from "./HomeWorks.module.css";

function PlayIcon() {
  return <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M6.3 3.8v12.4L16 10Z" fill="currentColor" /></svg>;
}

export function HomeWorks({ english = false }: { english?: boolean }) {
  const title = (work: VideoWork) => english ? work.englishTitle ?? work.title : work.title;
  const [activeWork, setActiveWork] = useState<VideoWork | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const trackRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const updateEdges = () => {
      const next = {
        start: track.scrollLeft <= 2,
        end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 2,
      };
      setEdges((current) => current.start === next.start && current.end === next.end ? current : next);
    };
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    track.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updateEdges);
    };
  }, []);

  useEffect(() => {
    if (!activeWork) return;
    const dialog = dialogRef.current;
    const video = videoRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      video?.pause();
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [activeWork]);

  const closePlayer = () => dialogRef.current?.close();
  const moveTrack = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const item = track.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const distance = (item?.getBoundingClientRect().width ?? track.clientWidth) + gap;
    track.scrollBy({
      left: distance * direction,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  return (
    <section className={styles.section} id="works" aria-labelledby="home-works-title">
      <div className={styles.inner}>
        <div className={styles.heading}>
          <div>
            <h2 id="home-works-title">{english ? "Watercolor films" : "水彩アニメの制作例"}</h2>
            <p id="home-works-hint">{english ? "Swipe to see more films." : "横にスワイプして、ほかの作品もご覧ください。"}</p>
          </div>
          <div className={styles.controls} role="group" aria-label={english ? "Browse films" : "制作例の表示を切り替える"}>
            <button type="button" aria-label={english ? "Previous film" : "前の制作例を見る"} aria-controls="home-works-track" disabled={edges.start} onClick={() => moveTrack(-1)}>{english ? "Previous" : "前の作品"}</button>
            <button type="button" aria-label={english ? "Next film" : "次の制作例を見る"} aria-controls="home-works-track" disabled={edges.end} onClick={() => moveTrack(1)}>{english ? "Next" : "次の作品"}</button>
          </div>
        </div>
        <ul className={styles.track} ref={trackRef} id="home-works-track" aria-label={english ? "Films with Japanese captions" : `動く絵本の映像${videoWorks.length}作品`} aria-describedby="home-works-hint" tabIndex={0}>
          {videoWorks.map((work) => (
            <li className={styles.item} key={work.id}>
              <button
                className={styles.posterButton}
                type="button"
                aria-label={english ? `Watch ${title(work)}` : `${work.title}の動画を見る`}
                aria-haspopup="dialog"
                onClick={(event) => {
                  document.querySelectorAll("video").forEach((video) => video.pause());
                  triggerRef.current = event.currentTarget;
                  setFailedId(null);
                  setActiveWork(work);
                }}
              >
                <Image
                  className={styles.poster}
                  src={work.posterSrc}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 88vw, (max-width: 900px) 48vw, 380px"
                  loading="lazy"
                />
                <span className={styles.playBadge}><PlayIcon /></span>
              </button>
              <div className={styles.posterFooter}>
                  <h3>{title(work)}</h3>
                  {typeof work.durationSeconds === "number" && <span className={styles.duration}>{formatWorkDuration(work.durationSeconds)}</span>}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <dialog
        className={styles.dialog}
        ref={dialogRef}
        aria-labelledby="work-player-title"
        onClose={() => setActiveWork(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closePlayer();
        }}
      >
        {activeWork && (
          <div>
            <div className={styles.dialogHeading}>
              <h2 id="work-player-title">{title(activeWork)}</h2>
              <button className={styles.closeButton} type="button" ref={closeRef} onClick={closePlayer} aria-label={english ? "Close film" : "動画を閉じる"}><span aria-hidden="true">×</span></button>
            </div>
            <div className={styles.playerViewport}>
              <video
                key={activeWork.id}
                ref={videoRef}
                controls
                autoPlay
                playsInline
                preload="metadata"
                poster={activeWork.posterSrc}
                width={activeWork.width}
                height={activeWork.height}
                onError={() => setFailedId(activeWork.id)}
                onCanPlay={() => setFailedId(null)}
                onPlay={(event) => {
                  document.querySelectorAll("video").forEach((video) => {
                    if (video !== event.currentTarget) video.pause();
                  });
                }}
                aria-label={english ? title(activeWork) : `${activeWork.title}の完成映像`}
              >
                <source src={activeWork.videoSrc} type="video/mp4" onError={() => setFailedId(activeWork.id)} />
                {english ? "Your browser cannot play this video." : "お使いのブラウザーでは動画を再生できません。"}
              </video>
            </div>
            {failedId === activeWork.id && <p className={styles.errorMessage} role="alert">
              {english ? "Unable to load the video." : "動画を読み込めませんでした。"}
              {activeWork.instagramUrl && <a href={activeWork.instagramUrl} target="_blank" rel="noopener noreferrer">{english ? "Watch on Instagram" : "Instagramで見る ↗"}</a>}
            </p>}
          </div>
        )}
      </dialog>
    </section>
  );
}
