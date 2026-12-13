# DatePicker

Use a stable `id` for each picker in the scene. `value` and `onChange`
use `{ start, end }` with inclusive ISO dates. Set both fields to empty
strings for an empty selection.

```jsx
import { DatePicker } from "@jayess/gui/calendar";

export function ReportDates({ onChange }) {
  return <DatePicker id="report-dates" mode="range" presentation="popover"
    initialMonth="2024-02-01" months={2} w={440}
    min="2024-02-01" max="2024-03-31" disabledDates={["2024-03-04"]}
    onChange={onChange} />;
}
```

| `mode` | Selection | Typed text |
| --- | --- | --- |
| `date` (default) | A single day in a month grid | `YYYY-MM-DD` |
| `range` | A start and end day across one or two months | `YYYY-MM-DD / YYYY-MM-DD` |
| `week` | The locale week containing the chosen day | `YYYY-MM-DD` |
| `month` | A whole month from a month grid | `YYYY-MM` |
| `year` | A whole calendar year from the year grid | `YYYY` |

`presentation="inline"` is the default. `presentation="popover"` adds a
field that opens the calendar when clicked. Enter submits typed text.
Arrow keys navigate the open calendar and Enter selects the focused date.
Escape dismisses the popover. Click a month or year heading to open its
chooser. Range mode defaults to two months. Set `months={1}` for a
single grid with navigation.

`initialMonth` accepts a full ISO date. `min` and `max` are inclusive.
Every day in the selected period must be inside the bounds and absent
from `disabledDates`. The same rules apply to typed and calendar input.
[Date-only values](calendar-dates.md)

Set `locale.weekStart` from `1` (Monday) to `7` (Sunday). Provide seven
`locale.weekdays` labels in Monday-first order and twelve `locale.months`
labels in January-first order. `timeZone` sets the zone used for today.
Pass `theme` and `style` to set fonts, outlines, and fills for dates,
ranges, endpoints, today, and unavailable days. [GUI themes](gui-theme.md)

Run `node custom-test/gui-calendar/run.js` to build the date picker probe.
It checks a range spanning leap day, disabled entries, locale ordering,
and typed and keyboard selection. [Probe source](../custom-test/gui-calendar/src/main.js)
