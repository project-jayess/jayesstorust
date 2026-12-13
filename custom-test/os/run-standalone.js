import { runSourceProbe } from "../standalone-compiler/run-source-probe.js";

const platform = { win32: "windows", darwin: "darwin", linux: "linux", freebsd: "freebsd" }[process.platform] ?? "unix";
const arch = { x64: "x64", ia32: "x86", arm64: "arm64", arm: "arm" }[process.arch] ?? "unknown";
await runSourceProbe(import.meta.url, "standalone_os", undefined, [platform, arch, "42"].join("\n"));
