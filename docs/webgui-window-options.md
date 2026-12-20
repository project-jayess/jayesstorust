# WebGUI window options

Pass the same optional settings object as the last argument to `open`,
`load`, or `loadDir`. For example, a toolbox can open at a specific position
and stay above normal windows.

```js
import { loadDir } from "jayess:webgui";

function main() {
  loadDir("./site", {
    title: "Toolbox",
    width: 520,
    height: 260,
    x: 120,
    y: 100,
    opacity: 0.92,
    alwaysOnTop: true,
    resizable: false,
    maximizable: false,
  });
  return 0;
}
```

| Option | Default | Behavior |
| --- | --- | --- |
| `title` | `"Jayess"` | Sets the native window title. |
| `width`, `height` | `1024`, `720` | Set the client size in logical pixels. Use positive integers. |
| `x`, `y` | OS placement | Request the upper-left position in physical desktop pixels. Negative coordinates can target a secondary display. If you give one coordinate, the other defaults to `0`. |
| `opacity` | `1` | Sets the opacity of the whole window on a scale from `0` (invisible) to `1` (opaque). X11 needs a compositor to show the effect. |
| `alwaysOnTop` | `false` | Requests placement above normal windows. |
| `resizable` | `true` | Lets the user resize the window. |
| `frame` | `true` | Shows the system border and title bar. Set `false` to draw your own title bar in HTML. |
| `minimizable`, `maximizable`, `closable` | `true` | Enable the corresponding title-bar buttons or custom controls. |

The desktop window manager can adjust placement and button availability.
[Native window attributes](https://docs.rs/winit/0.30.13/winit/window/struct.WindowAttributes.html) · [X11 window opacity](https://xdg.pages.freedesktop.org/xdg-specs/wm/latest-single/)

## Custom title bar

With `frame: false`, build the title bar in your page HTML and style it with
CSS. The page can call `window.jayess.controls` for native window actions.
Use `drag()` on a primary-button `pointerdown` over the title area.
Use `minimize()`, `toggleMaximize()`, and `close()` in button click handlers.

```js
const controls = window.jayess.controls;
document.querySelector("#title").addEventListener("pointerdown", (event) => {
  if (event.button === 0) controls.drag();
});
document.querySelector("#close").addEventListener("click", controls.close);
```

`controls` is available to the same top-level origin as the
[WebGUI request bridge](webgui-requests.md). A disabled button option also
disables its corresponding custom command.

Run `node custom-test/webgui-window-options/run.js` to open a translucent,
always-on-top window with an editable title bar. Close it to save the
executable in `custom-test/webgui-window-options/dist/`.
[Demo entry](../custom-test/webgui-window-options/src/main.js) · [Title bar HTML](../custom-test/webgui-window-options/src/site/index.html)
