# Date-only calendar values

`jayess:date` returns calendar records with `iso`, `year`, `month`, `day`,
and `weekday`. The ISO value is a `YYYY-MM-DD` string with a year from
0000 through 9999. Weekday numbers start with Monday at `1` and end
with Sunday at `7`.

```js
import { calendarDate, now, parseCalendarDate, shiftCalendarDate } from "jayess:date";

const today = calendarDate(now(), "Pacific/Auckland");
const nextWeek = shiftCalendarDate(today.iso, { days: 7 });
const checked = parseCalendarDate("2024-02-29");
```

`parseCalendarDate(text)` returns `null` if the date or its formatting is
invalid. `calendarDate(instant, zone)` projects a timestamp into a local
date. Pass an empty zone string to use the system time zone.

`shiftCalendarDate(iso, offset)` applies signed whole `years`, then
`months`, then `days`. It keeps the day of the month when it exists and
clamps it to the last day of the new month otherwise. Weeks are groups of
seven calendar days. An invalid zone, offset, or date passed to a shifting
or projection function raises a Jayess exception.
[Jiff civil dates](https://docs.rs/jiff/0.2.23/jiff/civil/struct.Date.html)

Use `tryShiftCalendarDate(iso, offset)` to receive `null` for invalid or
out-of-range shifts. `calendarPeriod(iso, mode, weekStart)` returns an
inclusive `{ start, end }` pair for `"date"`, `"week"`, `"month"`, or `"year"`.
Pass the first weekday from `1` through `7` for week mode. Invalid inputs
and periods outside the supported years return `null`. [Date pickers](gui-calendar.md)

These operations share calendar arithmetic with `formatClock`.
Run `node custom-test/calendar-date/run.js` to test leap days, month ends,
week boundaries, and the effect of selecting a different time zone.
[Live clocks](gui-clock.md)
