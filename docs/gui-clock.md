# Live clocks

Import `Clock` from `@jayess/gui/clock`. Give every clock a unique scene ID.
The clock starts with the current wall time and refreshes at the next
second boundary. Pass `timeZone` as an IANA name or omit it to use the
system time zone.

```jsx
import { Clock } from "@jayess/gui/clock";

function meetingClocks() {
  return (
    <scene w="260" h="82">
      <Clock id="local" x={12} y={4} showDate={true} />
      <Clock id="auckland" x={12} y={42} timeZone="Pacific/Auckland"
        offset={{ hours: 2, minutes: 30 }} hourCycle={12}
        style={{ fontSize: 20, color: "#275a9a" }} />
    </scene>
  );
}
```

`hourCycle` defaults to `24`. Set `showDate` for an ISO-style date before
the time. The theme accepts `fontFamily`, `fontSize`, and `textColor`.
Use `style` for a local override or `style.color` for the clock's text
color. Set `x`, `y`, `w`, and `h` to position and size the clock.
[GUI control themes](gui-theme.md)

`offset` accepts signed `years`, `days`, `hours`, `minutes`, and `seconds`.
Whole years and then whole days shift the displayed calendar in its
time zone. On a leap-day shift to a non-leap year the day becomes
February 28. Hours, minutes, and seconds add elapsed time after the
calendar shift, with millisecond precision. A day across a daylight
saving change can therefore span 23 or 25 elapsed hours.
[Jiff calendar spans](https://docs.rs/jiff/0.2.23/jiff/struct.Span.html)

## Redraw and offscreen use

Call `window.requestRender(view, surface)` to attach the canvas to a
window. While the window pumps events, scene frames can update the clock
and request presentation automatically. Replacing the scene discards the
old clock's pending refresh. Use `canvas.tickSceneFrames(surface)` to
advance a standalone canvas.
[Scene frame handlers](scene-input.md#frame-handlers)

## Fixed dates and probes

`formatClock(date, options)` from `jayess:date` uses the same time-zone,
offset, and format rules for a supplied date handle. It raises a Jayess
exception for an unknown zone, an invalid hour cycle, or an out-of-range
date or offset. The dependency is included when this function is used.

```js
import { formatClock, fromUnixMillis } from "jayess:date";

const time = formatClock(fromUnixMillis(0), {
  timeZone: "UTC", offset: { days: 1 }, showDate: true
});
// "1970-01-02 00:00:00"
```

- `node custom-test/gui-clock/run.js` verifies date offsets and offscreen updates.
- `node custom-test/gui-clock/run.js --desktop` builds a two-zone window and checks that it presents successive clock values. Run the printed executable to keep the window open.
