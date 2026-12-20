# Standard library architecture

See the [Jayess library guide](jayess-libraries.md) for source packages and the
[standard module inventory](standard-library-matrix.md) for built-in APIs.

Reserve `jayess:*` for standard-library imports. Write higher-level functions in Jayess when possible. Keep Rust runtime primitives focused on operations that need native platform facilities or value representations Jayess cannot yet express.

Validate each library slice through import resolution, Rust generation, and native execution. When an import names individual exports, preserve their reachable dependencies and required initialization. See the [language design](../Jayess.md) for the rules governing whole-module emission.

The window adapter exposes native input and accepts RGBA frames from an
application's renderer. Platform dependencies are selected from reachable
APIs. [Native windows](window.md)
