# Native audio and video

`jayess:media` plays local media using Media Foundation on Windows and
GStreamer on Linux. On Linux, install the GStreamer development libraries
to build and the plugins required for your input codecs to play. Check
`supported()` for backend availability.

- Open a file with `openAudio(path)` or `openVideo(path)`. To reuse a handle,
  call `createPlayer()` and `replaceSource(player, path, video)`.
- Call `play(player)`, `pause(player)`, or `seek(player, seconds)` to control
  playback. Use `setVolume(player, value)` for a volume from 0 to 1 and
  `setMuted(player, enabled)` to mute it.
- Use `setLoop(player, enabled)` and `setPlaybackRate(player, rate)` for
  repeat and speed. `status(player)` reports readiness, position and duration
  in seconds, playback settings, track availability, and any error.
- Call `close(player)` when done to release the decoder and audio resources.

`nextFrame(player)` returns a newly decoded video frame or null.
`currentFrame(player)` returns the last retrieved frame, including while
paused. A frame has `width`, `height`, and `pixels` fields. The pixels are a
tightly packed, row-major RGBA byte buffer. Pass the buffer to
`window.requestRender(view, frame.pixels, frame.width, frame.height)` or
use it as input to your own renderer. [Window frame buffers](window.md#frame-buffers)

Run `node --test test/native-media.test.js` to verify decoding, frame
dimensions, and playback settings with the small local fixtures.
