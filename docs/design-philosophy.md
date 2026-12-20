# Out-of-the-box design

A common operation in Jayess should be as direct as writing `1 + 1` to get
`2`. Application code describes the result it needs. The compiler, libraries,
and runtime handle the routine work shared by applications.

## Language and build defaults

Use straightforward expressions and calls with useful defaults. The compiler
infers types and value lifetimes where the source provides enough information.
It resolves imports and selects the necessary runtime support. When a program
uses an unsupported construct, report it where the developer wrote it.

The file APIs discover project settings and generate a Rust project. Use
`transpileFile` to write the project or `compileFile` to build it with Cargo.
Set project-wide choices in `package.json` or through the API when they differ
from the defaults. [Project settings](project-settings.md) ·
[Compiler architecture](compiler-architecture.md)

## Platform services

Use `jayess:window` for native windows and host events, and `jayess:dialog`
for system prompts and file pickers. Desktop programs define their own
drawing and pass RGBA frames to the window. [Native desktop APIs](jayess-libraries.md#native-desktop-apis)
