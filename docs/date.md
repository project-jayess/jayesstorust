# UTC dates

Import `now()`, `fromUnixMillis(value)`, and `parseIso(text)` from `jayess:date` to create immutable date handles. `now()` reads the wall clock. `fromUnixMillis` accepts a whole millisecond count relative to the Unix epoch, including negative values. Supported UTC years range from 0000 through 9999.

`toUnixMillis(date)` returns the timestamp and `toIsoString(date)` produces `YYYY-MM-DDTHH:mm:ss.sssZ`. `parseIso` accepts that exact UTC form and returns `null` for invalid input. UTC field getters expose the year, one-based month, day, hour, minute, second, and millisecond.

`addMillis(date, amount)` returns a shifted date, and `diffMillis(left, right)` returns the signed difference in milliseconds. Invalid numeric inputs and out-of-range dates raise catchable Jayess exceptions. `isDate(value)` checks for a date handle.

Dates can be stored in maps and sets. [Date handle identity](collection-handle-identity.md#utc-dates)

Projects using the date operations generate a Cargo manifest with a pinned Chrono dependency. Use `transpileFile()` to emit the project or `compileFile()` to build it. Run `node custom-test/date/run.js` to verify both modes. The probe prints `42` and saves its executable in `custom-test/date/dist/`.

`formatClock(date, options)` also formats a date in an IANA time zone and
applies signed calendar or elapsed offsets. [Time-zone formatting](gui-clock.md#fixed-dates-and-probes)

Use `parseCalendarDate`, `calendarDate`, and `shiftCalendarDate` to work
with local dates and date-only periods. [Date-only calendar values](calendar-dates.md)
