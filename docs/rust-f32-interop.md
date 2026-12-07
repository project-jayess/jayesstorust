# Rust single-precision floating-point interop

Rust `f32` maps to the Jayess number type. Inputs use Rust's `f64` to `f32` cast, which rounds to the nearest representable value with ties to even. Overflow rounds to infinity when it exceeds the rounding threshold, and tiny values can become signed zero. NaN remains NaN. Results widen to Jayess numbers without further rounding.

This conversion also applies to supported tuple, fixed-array, vector, and slice elements, including nullable values in options.

Run `node custom-test/rust-f32-interop/run.js` to verify rounding, infinity, signed zero, NaN, and aggregate conversions. The probe compares source-only output with the native build and saves an executable in its `dist` directory.
