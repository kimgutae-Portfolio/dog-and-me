"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../lib/analytics";
import styles from "../Home.module.css";

export function HomeFilmPreview({ english = false }: { english?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const teaser = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const pausedByUser = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const clip = teaser.current;
    if (!clip) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const syncPlayback = () => {
      if (!visible || document.hidden || dialog.current?.open || motion.matches || pausedByUser.current) {
        clip.pause();
      } else {
        // A blocked autoplay leaves the poster and both playback controls usable.
        void clip.play().catch(() => {});
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(clip);
    document.addEventListener("visibilitychange", syncPlayback);
    motion.addEventListener("change", syncPlayback);
    const player = dialog.current;
    player?.addEventListener("close", syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      motion.removeEventListener("change", syncPlayback);
      player?.removeEventListener("close", syncPlayback);
    };
  }, []);

  function openFilm() {
    document.querySelectorAll("video").forEach(element => element.pause());
    dialog.current?.showModal();
    const video = film.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => { /* Full film has native playback controls. */ });
    trackEvent("hero_film_play", { page_path: window.location.pathname });
  }

  function toggleTeaser() {
    const clip = teaser.current;
    if (!clip) return;
    pausedByUser.current = !clip.paused;
    if (clip.paused) void clip.play().catch(() => setUnavailable(true));
    else clip.pause();
  }

  return (
    <div className={styles.cinema} id="sample-film">
      <video ref={teaser} className={styles.teaser} muted loop playsInline preload="none"
        poster="/film/moka/04-storybook-autumn.webp" src="/film/moka/home-preview.mp4"
        aria-label={english ? "Silent preview of Moka’s watercolor film" : "モカの水彩アニメのプレビュー（音声なし）"}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setUnavailable(true)}
        onTimeUpdate={({ currentTarget }) => {
          if (progress.current && currentTarget.duration) {
            progress.current.style.transform = `scaleX(${currentTarget.currentTime / currentTarget.duration})`;
          }
        }} />
      <button className={styles.watch} type="button" aria-haspopup="dialog" onClick={openFilm}
        aria-label={english ? "Play Moka’s full film with sound, 39 seconds, Japanese captions" : "モカの完成動画を見る（39秒・音声あり）"}>
        <span className={styles.playIcon}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path fill="currentColor" d="M7 4.8a1 1 0 0 1 1.53-.85L20 11.15a1 1 0 0 1 0 1.7L8.53 20.05A1 1 0 0 1 7 19.2Z" />
          </svg>
        </span>
        {english ? "Watch full film" : "完成動画を見る"} <span className={styles.duration}>0:39</span>
      </button>
      {!unavailable && (
        <>
          <button className={styles.toggle} type="button" onClick={toggleTeaser}
            aria-label={english ? (playing ? "Pause preview" : "Play preview") : (playing ? "プレビューを一時停止" : "プレビューを再生")}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
              <path d={playing ? "M5 4h5v16H5zm9 0h5v16h-5z" : "M6 3v18l14-9z"} />
            </svg>
          </button>
          <span className={styles.timeline} aria-hidden="true"><span ref={progress} /></span>
        </>
      )}
      <dialog className={styles.preview} ref={dialog} aria-label={english ? "Five memories with Moka" : "モカと、五つの記憶"}
        onClose={() => film.current?.pause()}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div>
          <h2>{english ? "Five memories with Moka" : "モカと、五つの記憶"}</h2>
          <button type="button" aria-label={english ? "Close film" : "映像を閉じる"} onClick={() => dialog.current?.close()}>×</button>
        </div>
        <video ref={film} controls playsInline preload="none" poster="/film/moka/04-storybook-autumn.webp"
          src="/film/moka/complete-film.mp4" aria-label={english ? "Moka’s film with Japanese captions" : "モカの動く絵本"} />
      </dialog>
    </div>
  );
}
