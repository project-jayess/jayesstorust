# Animated Skia XML images

Set `autoplay="true"` on a file-backed image to decode its frames and play them using the scene's explicit clock. Without autoplay, an image shows its first frame. Raster handles supplied in the `images` map remain static.

Animated WebP files use the same frame decoder as `image.loadAnimatedWebp`. Scene playback uses its explicit clock and playback attributes for those frames.

```xml
<image src="./spinner.gif" autoplay="true" loopcount="2" w="32" h="32"/>
```

Call `canvas.tickAnimations(surface, elapsedMillis)` with the elapsed time since the previous tick. Playback advances by whole positive milliseconds and uses frame durations from the encoded file. Omit `loopcount` to loop indefinitely. Zero holds the first frame, and a positive count holds the final frame after that many cycles.

A tick returns `true` when it redraws a changed visible frame. Call `window.present(view, surface)` separately to show it in a window. Two surfaces drawn from the same parsed scene can advance independently.

## Selecting a playback range

`startframe` and `endframe` are zero-based, inclusive frame indices. Indices wrap modulo the source frame count. `starttime` and `endtime` are source milliseconds and take precedence over the corresponding frame attributes. Time values wrap modulo the source duration, and `endtime` is exclusive. An end at or before the start spans the source loop boundary.

`duration` sets the positive length of one selected-range cycle in milliseconds, scaling the original frame timing proportionally. With autoplay disabled, a ranged image holds at the selected start. Invalid values during a stable-ID update leave playback unchanged.

Run `node custom-test/skia-scene-animation/run.js` to generate a two-frame GIF and verify frame boundaries, loop limits, and independent playback.

Run `node custom-test/skia-scene-playback/run.js` to verify wrapped ranges, paused frames, and scaled timing.

## Sharing decoded frames

`loadAnimation(path)` from `jayess:image` decodes a local file once and returns an immutable animation handle. Pass it under an explicit key in a scene's `images` map alongside ordinary raster handles. An image element uses the same playback options as a file-backed element. Each destination surface keeps its own clock even when several scenes share the decoded frames.

```js
import { loadAnimation } from "jayess:image";
import { renderScene } from "jayess:canvas";

const clip = loadAnimation("./frames.gif");
const scene = renderScene(
  '<scene w="32" h="32"><image src="clip" autoplay="true" w="32" h="32"/></scene>',
  { images: { clip: clip } }
);
```

Run `node custom-test/skia-animation-handle/run.js` to compare independent playback from a shared handle.
