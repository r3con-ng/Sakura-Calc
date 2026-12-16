import React, { useCallback, useEffect, useRef, useState } from "react";

const h = React.createElement;
const track = import.meta.env.BASE_URL + "audio/blue-bird.mp3";

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const wantsPlayback = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("Starting music…");
  const [volume, setVolume] = useState(25);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !wantsPlayback.current) return;
    try {
      await audio.play();
    } catch (error) {
      if (!wantsPlayback.current || error.name === "AbortError") return;
      setStatus(error.name === "NotAllowedError" ? "Press play or interact to start" : "Audio unavailable — press play to retry");
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = 0.25;
    void play();
    const startAfterInteraction = (event) => {
      if (event.target instanceof Element && event.target.closest(".music-player")) return;
      if (wantsPlayback.current && audio.paused) void play();
    };
    window.addEventListener("pointerdown", startAfterInteraction);
    window.addEventListener("keydown", startAfterInteraction);
    return () => {
      window.removeEventListener("pointerdown", startAfterInteraction);
      window.removeEventListener("keydown", startAfterInteraction);
      audio.pause();
    };
  }, [play]);

  function toggle() {
    const audio = audioRef.current;
    if (!audio.paused) {
      wantsPlayback.current = false;
      audio.pause();
    } else {
      wantsPlayback.current = true;
      void play();
    }
  }

  return h("section", { className: "music-player", "aria-label": "Background music" },
    h("audio", { ref: audioRef, src: track, loop: true, preload: "metadata",
      onPlaying: () => { setPlaying(true); setStatus("Playing · Loop on"); },
      onPause: () => { setPlaying(false); setStatus("Paused"); },
      onError: () => { setPlaying(false); setStatus("Audio unavailable — try reloading"); }
    }),
    h("button", { type: "button", className: "music-toggle", onClick: toggle,
      "aria-label": playing ? "Pause background music" : "Play background music",
      title: playing ? "Pause music" : "Play music" },
      h("span", { "aria-hidden": "true" }, playing ? "Ⅱ" : "▶")),
    h("div", { className: "music-info" },
      h("span", { className: "music-title" }, "Blue Bird · Naruto"),
      h("span", { className: "music-status", role: "status" }, status)),
    h("label", { className: "music-volume" },
      h("span", null, "Volume"),
      h("input", { type: "range", min: 0, max: 100, value: volume, "aria-label": "Music volume",
        onChange: (event) => {
          const next = Number(event.target.value);
          audioRef.current.volume = next / 100;
          setVolume(next);
        } }))
  );
}
