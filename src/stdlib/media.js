import { nullable, recordType } from "../semantic/value-types.js";
import { skiaDependency } from "./skia.js";
import { win32Dependency } from "./win32.js";

const runtime = (name) => ({
  module: `jayess_${name.replaceAll("-", "_")}`,
  source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
});
const bindings = win32Dependency([
  "Win32_Foundation", "Win32_Graphics_Dxgi_Common", "Win32_Graphics_Imaging",
  "Win32_Media_MediaFoundation", "Win32_System_Com",
], ["media-windows", "media-windows-platform", "media-windows-frame"].map(runtime));
const core = { name: "windows-core", alias: "windows_core", location: { version: "=0.62.2" }, target: "cfg(windows)" };
const linux = [
  ["gstreamer", "gst", "0.25.3"],
  ["gstreamer-app", "gst_app", "0.25.2"],
  ["gstreamer-video", "gst_video", "0.25.2"],
].map(([name, alias, version]) => ({
  name, alias, location: { version: `=${version}` }, target: 'cfg(target_os = "linux")', rustAwareResolver: true,
}));
const handle = "nativeMedia";
const status = recordType([
  ["open", "boolean"], ["ready", "boolean"], ["position", "number"], ["duration", "number"],
  ["playing", "boolean"], ["ended", "boolean"], ["muted", "boolean"], ["volume", "number"],
  ["looping", "boolean"], ["hasAudio", "boolean"], ["hasVideo", "boolean"], ["error", "string"],
]);
const native = (symbol, parameterTypes, returnType = "boolean") => ({
  rustPath: `crate::jayess_media::${symbol}`, parameterTypes, returnType,
  dependencies: [skiaDependency, bindings, core, ...linux],
  runtimeSupport: ["media", "media-frame", "media-linux", "media-linux-control", "media-linux-frame"].map(runtime),
});

export const mediaBuiltins = new Map([
  ["supported", native("supported", [])],
  ["openVideo", native("open_video", ["string"], handle)],
  ["openAudio", native("open_audio", ["string"], handle)],
  ["status", native("status", [handle], status)],
  ["play", native("play", [handle])],
  ["pause", native("pause", [handle])],
  ["seek", native("seek", [handle, "number"])],
  ["setVolume", native("volume", [handle, "number"])],
  ["setMuted", native("mute", [handle, "boolean"])],
  ["setLoop", native("looping", [handle, "boolean"])],
  ["nextFrame", native("next_frame", [handle], nullable("rasterSurface"))],
  ["close", native("close", [handle], "null")],
]);
