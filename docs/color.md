# Color helpers

Import these helpers from `jayess:color`. Colors are ordinary records with integer `red`, `green`, and `blue` channels from 0 to 255, and an `alpha` channel from 0 to 1.

- `rgb(red, green, blue)` creates an opaque color. `rgba(red, green, blue, alpha)` sets the alpha channel explicitly.
- `parse(text)` accepts `#rgb`, `#rrggbb`, `rgb(...)`, and `rgba(...)`. Hex digits are case-insensitive.
- `toHex(color)` emits lowercase `#rrggbb`. `withAlpha(color, alpha)` returns a new record with the requested alpha.
- `mix(left, right, amount)` interpolates the four channels. `lighten(color, amount)` and `darken(color, amount)` blend the RGB channels toward white or black while preserving alpha. RGB results round to the nearest integer, with half values rounded up.

Blend amounts must be between 0 and 1. Invalid color text or out-of-range channels and amounts raise catchable Jayess exceptions.

Run `node custom-test/color/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/color/dist/`.
