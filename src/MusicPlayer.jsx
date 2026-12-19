import React, { useCallback, useEffect, useRef, useState } from "react";

const track = import.meta.env.BASE_URL + "audio/blue-bird-80.webm";
const audioType = "audio/webm";
const cacheName = "sakuracalc-audio-v1";

// Versioned, origin-local storage survives reloads when the browser permits it.
async function openAudioCache() {
  try {
    return await window.caches?.open(cacheName);
  } catch {
    return undefined; // Private browsing, quota or an insecure context.
  }
}

async function downloadTrack(signal, retry, onProgress) {
  const cache = await openAudioCache();
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  if (cache && !retry) {
    try {
      const saved = await cache.match(track);
      if (saved) {
        const blob = await saved.blob();
        if (blob.size) return blob;
      }
    } catch {
      // Cache failure must never prevent normal playback.
    }
  }

  const response = await fetch(track, { signal, cache: retry ? "reload" : "force-cache" });
  if (!response.ok) throw new Error("Audio download failed");
  const total = Number(response.headers.get("content-length"));
  let blob;
  if (response.body && total > 0) {
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      onProgress(Math.min(100, Math.floor(received / total * 100)));
    }
    blob = new Blob(chunks, { type: audioType });
  } else {
    blob = new Blob([await response.blob()], { type: audioType });
  }
  if (!blob.size) throw new Error("Empty audio download");
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  if (cache) {
    try {
      await cache.put(track, new Response(blob, { headers: { "Content-Type": audioType } }));
    } catch {
      // Continue with memory playback if storage is unavailable or full.
    }
  }
  return blob;
}

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const sourceReady = useRef(false);
  const wantsPlayback = useRef(true);
  const playPending = useRef(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [queued, setQueued] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("Loading music…");
  const [progress, setProgress] = useState(null);
  const [volume, setVolume] = useState(25);
  const [attempt, setAttempt] = useState(0);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!sourceReady.current || !wantsPlayback.current || !audio?.paused || playPending.current) return;
    playPending.current = true;
    try {
      await audio.play();
    } catch (error) {
      if (!sourceReady.current || !wantsPlayback.current || error.name === "AbortError") return;
      setPlaying(false);
      setStatus(error.name === "NotAllowedError" ? "Ready · press play" : "Audio unavailable · retry");
      if (error.name !== "NotAllowedError") setFailed(true);
    } finally {
      playPending.current = false;
    }
  }, []);

  useEffect(() => {
    audioRef.current.volume = volume / 100;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    const controller = new AbortController();
    let objectUrl;

    async function loadTrack() {
      setReady(false);
      setFailed(false);
      setProgress(null);
      setStatus("Loading music…");
      try {
        // Load a complete cached/downloaded Opus file before starting.
        const blob = await downloadTrack(controller.signal, attempt > 0, setProgress);
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        audio.src = objectUrl;
        sourceReady.current = true;
        setReady(true);
        // Avoid flashing "Ready" while an allowed autoplay is starting; the
        // play() catch path sets the press-play status if the browser blocks it.
        setStatus(wantsPlayback.current ? "Starting music…" : "Ready · press play");
        void play();
      } catch (error) {
        if (controller.signal.aborted) return;
        setFailed(true);
        setStatus("Download failed · retry");
      }
    }
    void loadTrack();

    // Browsers may require a user gesture before audible autoplay.
    const startAfterInteraction = event => {
      if (event.target instanceof Element && event.target.closest(".music-player")) return;
      if (sourceReady.current && wantsPlayback.current && audio.paused && !audio.error) void play();
    };
    window.addEventListener("click", startAfterInteraction);
    window.addEventListener("keydown", startAfterInteraction);

    return () => {
      controller.abort();
      sourceReady.current = false;
      window.removeEventListener("click", startAfterInteraction);
      window.removeEventListener("keydown", startAfterInteraction);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [play, attempt]);

  function toggle() {
    const audio = audioRef.current;
    if (failed) {
      wantsPlayback.current = true;
      setQueued(true);
      setAttempt(value => value + 1);
      return;
    }
    if (!ready) {
      wantsPlayback.current = !wantsPlayback.current;
      setQueued(wantsPlayback.current);
      return;
    }
    if (audio.paused && !playPending.current) {
      wantsPlayback.current = true;
      void play();
    } else {
      wantsPlayback.current = false;
      audio.pause();
    }
  }

  function mediaError() {
    if (!sourceReady.current) return;
    sourceReady.current = false;
    setPlaying(false);
    setFailed(true);
    setStatus("Audio unavailable · retry");
  }

  const loading = !ready && !failed;
  const active = !failed && (loading ? queued : playing);
  const action = failed ? "Retry background music" : loading
    ? (queued ? "Cancel automatic playback" : "Play when loaded")
    : (playing ? "Pause background music" : "Play background music");
  const visualMessage = loading
    ? "Loading music…" + (progress === null ? "" : " " + progress + "%") + (queued ? "" : " · autoplay off")
    : status;
  // Keep rapidly changing download percentages out of the live region.
  const liveMessage = loading
    ? "Loading music…" + (queued ? "" : " · autoplay off")
    : status;

  return (
    <section className="music-player" aria-label="Background music">
      <audio ref={audioRef} loop preload="auto"
        onPlay={() => { setPlaying(true); setStatus("Starting music…"); }}
        onPlaying={() => { setPlaying(true); setStatus("Playing · Loop on"); }}
        onWaiting={() => { if (!audioRef.current.paused) setStatus("Buffering…"); }}
        onStalled={() => { if (!audioRef.current.paused) setStatus("Buffering…"); }}
        onPause={() => { if (sourceReady.current) { setPlaying(false); setStatus("Paused"); } }}
        onError={mediaError} />
      <button type="button" className="music-toggle" onClick={toggle}
        aria-label={action} title={action}>
        <span aria-hidden="true">{failed ? "↻" : active ? "Ⅱ" : "▶"}</span>
      </button>
      <div className="music-info">
        <span className="music-title">Blue Bird · Naruto</span>
        <span className="music-status-line" aria-hidden="true">
          <span className="music-status">{visualMessage}</span>
        </span>
        <span className="sr-only" role="status" aria-live="polite">{liveMessage}</span>
      </div>
      <label className="music-volume">
        <span>Volume</span>
        <input type="range" min="0" max="100" value={volume} aria-label="Music volume"
          onChange={event => setVolume(Number(event.target.value))} />
      </label>
    </section>
  );
}
