"use client";

import { useEffect, useRef, useState } from "react";

export function MusicToggle({ className }: { className: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    setFailed(false);
    if (audio.error) audio.load();
    void audio.play().catch((error) => {
      if (audioRef.current !== audio || error.name === "AbortError") return;
      setPlaying(false);
      setFailed(true);
    });
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/quiet-hours.mp3"
        preload="none"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <button
        type="button"
        className={`music-toggle ${className}`}
        aria-label={failed ? "Retry music" : "Background music"}
        aria-pressed={playing}
        title={playing ? "Pause Quiet Hours" : "Play Quiet Hours, an ambient instrumental"}
        onClick={handleToggle}
      >
        <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 3.5 5.8 7H2.5v6h3.3l4.2 3.5z" />
          {playing ? <path d="M13 7a4.3 4.3 0 0 1 0 6m2.5-8.5a7.8 7.8 0 0 1 0 11" /> : <path d="m13.2 8 4 4m0-4-4 4" />}
        </svg>
        {failed ? "Retry music" : "Music"}
      </button>
      <span className="sr-only" role="status">{failed ? "Background music could not play. Try again." : ""}</span>
    </>
  );
}
