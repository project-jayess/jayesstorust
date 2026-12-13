# Native video and audio players

Import `VideoPlayer` and `AudioPlayer` from `@jayess/gui/media`. The
components use the Skia scene for the picture, controls, keyboard focus,
and seeking. Windows uses Media Foundation and Linux uses GStreamer to
decode local files and play audio through the system output. A video's
audio and frames follow the same playback clock. [Media Foundation frame delivery](https://learn.microsoft.com/en-us/windows/win32/api/mfmediaengine/nf-mfmediaengine-imfmediaengine-transfervideoframe) · [GStreamer playback](https://gstreamer.freedesktop.org/documentation/playback/playbin.html)

```jsx
import * as canvas from "jayess:canvas";
import * as media from "jayess:media";
import { AudioPlayer, VideoPlayer } from "@jayess/gui/media";

function makePlayers(video, audio) {
  return canvas.renderScene(<scene w="860" h="420" background="#e9f1f5">
    <VideoPlayer id="preview" player={video} frameSource="previewFrame" x={12} y={12}/>
    <AudioPlayer id="sound" player={audio} x={510} y={12} w={330}/>
  </scene>, { images: { previewFrame: canvas.create(1, 1) } });
}

const video = media.openVideo("media/video.mp4");
const audio = media.openAudio("media/audio.wav");
const surface = makePlayers(video, audio);
```

Register a raster placeholder for every video `frameSource`. The player
replaces that image as frames arrive and preserves the source aspect ratio.
Present the surface with `window.requestRender` and forward window input to
the scene. Scene frame handlers refresh playback while the window pumps
events. An offscreen scene can advance using `canvas.tickSceneFrames`.
[Scene frame handlers](scene-input.md#frame-handlers)

Both players have play and pause, restart, mute, loop, volume, and a timeline.
Click or drag the timeline to seek. With timeline focus, the arrow keys move
five seconds and Home and End seek to the endpoints. Use `theme` and `style`
to set control colors and fonts. The app owns the player handles. Call
`media.pause` when hiding a page if playback should stop, and call
`media.close` when releasing a player.

## Native API

| API | Behavior |
| --- | --- |
| `supported()` | Reports whether this target includes a playback backend. Windows and Linux are supported. |
| `openVideo(path)`, `openAudio(path)` | Open a local media file and start loading it. Both start paused. |
| `status(player)` | Reports readiness, active tracks, duration and position in seconds, playback and loop state, volume, mute state, and an error string. |
| `play`, `pause`, `seek`, `setVolume`, `setMuted`, `setLoop` | Control playback. Seek uses seconds and volume uses `0` to `1`. Commands return `true` on success. |
| `nextFrame(player)` | Returns the latest new Skia image, or `null` while no new video frame is available. The JSX video component calls it automatically. |
| `close(player)` | Releases decoding and audio resources. Subsequent commands on the handle return `false`. |

## Platform setup

Playback formats depend on installed codecs. The workbench uses an
H.264/AAC MP4 and a PCM WAV. [Windows Media Foundation formats](https://learn.microsoft.com/en-us/windows/win32/medfound/supported-media-formats-in-media-foundation)

On Ubuntu, install the development libraries for compiling the Rust bindings
and the runtime plugins for the workbench fixtures.

```sh
sudo apt install libgstreamer1.0-dev libgstreamer-plugins-base1.0-dev \
    gstreamer1.0-plugins-good gstreamer1.0-libav
```

The Linux probe ran with Rust 1.93.1 and a PulseAudio virtual sink. To hear
playback, run the workbench in a desktop session with an audio output.

Run `node custom-test/skia-gui-full-test/run.js --open`, then select **Media**.
[Skia workbench checks](skia-gui-full-test.md)
