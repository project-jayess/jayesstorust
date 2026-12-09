# Scene scrolling

Groups, text boxes, and closed-shape labels accept `overflow`, `overflow-x`, and `overflow-y`. The per-axis attributes override `overflow`. Give scrollable elements an ID.

| Mode | Clipping and movement |
| --- | --- |
| `visible` | Content extends past the viewport on that axis and the offset stays at zero. This is the default for groups. |
| `hidden` | The viewport clips that axis and its offset stays at zero. This is the default for text. |
| `auto` | The axis scrolls and shows a scrollbar when the measured content exceeds the visible area. |
| `scroll` | The scrollbar stays visible and movement is limited to the measured range. |

```xml
<group id="results" x="12" y="12" w="220" h="160"
  overflow-x="hidden" overflow-y="auto">
  <text id="note" w="190" h="72" text-input="true" overflow-y="auto">Edit this note</text>
  <rectangle x="8" y="190" w="180" h="36" fill="#49a"/>
</group>
```

Wheel input uses both deltas. A horizontal-only pane also accepts a vertical-only wheel delta. Starting at the topmost pane, the event travels up its ancestors until an offset changes. Track clicks, thumb drags, wheel input, and caret follow clamp to the same limits. Bars reserve part of the viewport. Painting, hit testing, and caret navigation use the remaining visible area.

Run `node custom-test/scene-scroll/run.js` to check nested wheel routing, track clicks, thumb drags, and caret follow. [Renderer statistics](scene-rendering-metrics.md)
