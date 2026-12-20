# Configuration loading

`jayess:config` loads UTF-8 JSON, TOML, INI, and dotenv configuration files. `loadSync(path)` selects the parser using the case-insensitive extension `.json`, `.toml`, `.ini`, or `.env`. A file named `.env` also selects dotenv. Unknown extensions, malformed files, and non-object roots raise catchable exceptions.

Use `loadJsonSync`, `loadTomlSync`, `loadIniSync`, or `loadDotenvSync` to select a parser explicitly. Each loader has a task-returning form without the `Sync` suffix. The task reads and parses the file when consumed by `await` or `waitSync`. Automatic format selection and explicit TOML loading include the TOML dependency in the generated Cargo project.

Loaded configurations use the [dynamic JSON value type](json-parse.md). INI and dotenv field values remain strings. `merge(base, override)` creates a shallow overlay where an override replaces the entire value at a matching key. `get(config, key, fallback)` uses the fallback only for an absent key. `requireKey(config, key)` raises a catchable exception for an absent key. Use JSON accessors to read typed values from these operations.

Run `node custom-test/config/run.js` to compare both compiler modes and build the native probe. Run the executable from the repository root so it can read the checked-in fixtures. It prints `42` on success.

Use `node custom-test/config/run-standalone.js` to build the same probe through
the importable compiler library. The explicit JSON, INI, and dotenv loaders
also work in the standalone string API. TOML and automatic format selection
use a file build so the compiler can record the Cargo dependency.
