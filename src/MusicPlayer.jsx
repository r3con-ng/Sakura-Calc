import React, { useCallback, useEffect, useRef, useState } from "react";

const track = import.meta.env.BASE_URL + "audio/blue-bird.mp3";

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const wantsPlayback = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("Starting music…");
  const [volume, setVolume] = useState(25);

  const play = useCallback(async () => {
    if (!wantsPlayback.current || !audioRef.current) return;
    try {
      await audioRef.current.play();
    } catch (error) {
      if (!wantsPlayback.current || error.name === "AbortError") return;
      setStatus(error.name === "NotAllowedError"
        ? "Press play or interact to start" : "Audio unavailable — try reloading");
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = 0.25;
    void play();
    // Click handles both mouse and touch activation.
    const startAfterInteraction = event => {
      if (event.target instanceof Element && event.target.closest(".music-player")) return;
      if (wantsPlayback.current && audio.paused && !audio.error) void play();
    };
    window.addEventListener("click", startAfterInteraction);
    window.addEventListener("keydown", startAfterInteraction);
    return () => {
      window.removeEventListener("click", startAfterInteraction);
      window.removeEventListener("keydown", startAfterInteraction);
      audio.pause();
    };
  }, [play]);

  function toggle() {
    const audio = audioRef.current;
    if (audio.paused) {
      wantsPlayback.current = true;
      void play();
    } else {
      wantsPlayback.current = false;
      audio.pause();
    }
  }

  function changeVolume(event) {
    const next = Number(event.target.value);
    audioRef.current.volume = next / 100;
    setVolume(next);
  }

  return (
    <section className="music-player" aria-label="Background music">
      <audio ref={audioRef} src={track} loop preload="metadata"
        onPlay={() => { setPlaying(true); setStatus("Starting music…"); }}
        onPlaying={() => { setPlaying(true); setStatus("Playing · Loop on"); }}
        onPause={() => { setPlaying(false); setStatus("Paused"); }}
        onError={() => { setPlaying(false); setStatus("Audio unavailable — try reloading"); }} />
      <button type="button" className="music-toggle" onClick={toggle}
        aria-label={playing ? "Pause background music" : "Play background music"}
        title={playing ? "Pause music" : "Play music"}>
        <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
      </button>
      <div className="music-info">
        <span className="music-title">Blue Bird · Naruto</span>
        <span className="music-status" role="status">{status}</span>
      </div>
      <label className="music-volume">
        <span>Volume</span>
        <input type="range" min="0" max="100" value={volume} aria-label="Music volume" onChange={changeVolume} />
      </label>
    </section>
  );
}
