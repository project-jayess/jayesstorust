# Skia XML images

Pass named raster handles in the optional `images` map on `canvas.parseScene` or `canvas.renderScene`. An image element uses its `src` as the map key, or its `id` when `src` is omitted. Width and height define the destination box and follow the scene's layout rules.

```js
const scene = canvas.renderScene(
  '<scene w="120" h="80"><image id="logo" src="brand" x="8" y="8" w="72" h="48"/></scene>',
  { images: { brand: logoSurface, alternate: alternateSurface } }
);
canvas.setAttribute(scene, "logo", "src", "alternate");
```

The scene takes a Skia snapshot of each supplied `jayess:canvas` or `jayess:image` raster handle when it is created. Later changes to the original raster leave the scene snapshot intact.

## Local files

When an explicit `src` has no matching raster handle, the generated program tries it as a local file. Relative paths resolve from the executable process's working directory. Skia decodes the file to a static raster, and the scene caches that raster under the source string. Create a fresh scene to pick up changes to a file already cached in a scene. An omitted `src` uses `id` only as a handle key.

Missing, unreadable, or undecodable images produce a runtime diagnostic during initial rendering. During a stable-ID update they reject the update and preserve the previous scene. URL sources and direct UNC paths are rejected by the file loader.

Use `packXml` and `packImage` to embed the scene text and named images in the executable. [Packed scene assets](skia-packed-assets.md)

Run `node custom-test/skia-scene-image/run.js` to build the probe and compare PNGs for snapshot isolation and source changes.

Run `node custom-test/skia-scene-image-file/run.js` to verify runtime decoding, cached files, and handle precedence. File-backed images can also opt into explicit playback. [Animated XML images](skia-xml-animation.md)

## Live raster replacement

Call `canvas.setSceneImage(surface, source, image)` to replace a raster
registered in the scene's `images` map. Visible uses of that key update
while the scene keeps focus, handlers, and scroll positions. It returns
`true` when the replacement repaints the canvas. Set `fit="contain"` on
`<image>` to center it at its original aspect ratio inside its box. The
default `fit="stretch"` fills the box. [Native media components](gui-media.md)
