# Browser-test audio fixture

`tone-1.2s.webm` is a 1.208-second, 440 Hz sine tone encoded as mono Opus in WebM
(3,423 bytes). It is an original synthesized test signal with no third-party
recording or music. Browser tests intercept the bundled track URL and serve this
fixture in its place so playback, looping, caching and error-path coverage stays
small and deterministic.

Reproduce it with FFmpeg:

    ffmpeg -f lavfi -i "sine=frequency=440:duration=1.2" \
      -af volume=0.08 -c:a libopus -b:a 16k -ar 48000 -ac 1 -f webm \
      tests/fixtures/tone-1.2s.webm
