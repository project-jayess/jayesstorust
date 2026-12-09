# GPU-backed Skia canvases

`jayess:gpu.createCanvas(width, height, backend)` creates a transparent
off-screen canvas. Pass positive integer dimensions. The optional backend
defaults to `"auto"`.

| Backend | Selection |
| --- | --- |
| `"auto"` | Try Direct3D 12 hardware on Windows and use software if surface creation fails. Other targets use software. |
| `"software"` | Use Skia's software renderer. |
| `"direct3d12"` | Require a Direct3D 12 hardware surface. An unavailable backend throws a catchable string. |

`gpu.backend(surface)` returns `"direct3d12"` or `"software"` for an
existing canvas or image. Windows targets that create GPU canvases enable
Skia's Direct3D feature. [Rust Skia backend features](https://github.com/rust-skia/rust-skia/blob/master/skia-safe/README.md)

```js
import { fillRect, savePng } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { backend, createCanvas } from "jayess:gpu";

function main() {
  const surface = createCanvas(320, 180);
  fillRect(surface, 12, 12, 120, 90, rgba(42, 120, 220, 1));
  print(backend(surface));
  return savePng(surface, "canvas.png") ? 0 : 1;
}
```

The surface works with the [canvas and image APIs](skia-canvas.md). PNG
output, drawing into other surfaces, and window presentation use raster
snapshots read back from the GPU. Those snapshots can outlive their
source surface.

Run `node custom-test/skia-gpu-canvas/run.js` to compare transpile-only
and native output and build the probe. The executable under
`custom-test/skia-gpu-canvas/dist/` prints its selected backend and `42`.
Set `JAYESS_DISABLE_GPU=1` in the executable's environment to reproduce
automatic software fallback on Windows. The probe also checks that an
explicit Direct3D 12 request throws under that setting.

For device handles, window-backed frame commands, and GPU resources, see the [GPU device and frame API](gpu-frames.md).
