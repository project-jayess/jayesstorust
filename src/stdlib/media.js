import { nullable, recordType } from "../semantic/value-types.js";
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
const frame = recordType([["width", "number"], ["height", "number"], ["pixels", "bytes"]]);
const status = recordType([
  ["open", "boolean"], ["ready", "boolean"], ["position", "number"], ["duration", "number"],
  ["playing", "boolean"], ["ended", "boolean"], ["muted", "boolean"], ["volume", "number"],
  ["looping", "boolean"], ["hasAudio", "boolean"], ["hasVideo", "boolean"], ["error", "string"],
  ["playbackRate", "number"],
]);
const native = (symbol, parameterTypes, returnType = "boolean") => ({
  rustPath: `crate::jayess_media::${symbol}`, parameterTypes, returnType,
  dependencies: [bindings, core, ...linux],
  runtimeSupport: ["media", "media-frame", "media-linux", "media-linux-control", "media-linux-frame"].map(runtime),
});

export const mediaBuiltins = new Map([
  ["supported", native("supported", [])],
  ["openVideo", native("open_video", ["string"], handle)],
  ["openAudio", native("open_audio", ["string"], handle)],
  ["createPlayer", native("create_player", [], handle)],
  ["replaceSource", native("replace_source", [handle, "string", "boolean"])],
  ["resolveSource", native("resolve_source", ["string"], "string")],
  ["status", native("status", [handle], status)],
  ["play", native("play", [handle])],
  ["pause", native("pause", [handle])],
  ["seek", native("seek", [handle, "number"])],
  ["setVolume", native("volume", [handle, "number"])],
  ["setMuted", native("mute", [handle, "boolean"])],
  ["setLoop", native("looping", [handle, "boolean"])],
  ["setPlaybackRate", native("playback_rate", [handle, "number"])],
  ["nextFrame", native("next_frame", [handle], nullable(frame))],
  ["currentFrame", native("current_frame", [handle], nullable(frame))],
  ["close", native("close", [handle], "null")],
]);
