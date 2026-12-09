import { recordType } from "../semantic/value-types.js";

const vendor = (file) => new URL(`../rust/vendor/sokol/${file}`, import.meta.url);
const cc = {
  name: "cc", alias: "cc", build: true, location: { version: "=1.13.0" },
  nativeLibrary: {
    name: "jayess_sokol_sdk",
    files: [
      { filename: "jayess_sokol_gfx.h", source: vendor("sokol_gfx.h") },
      { filename: "jayess_sokol_LICENSE", source: vendor("LICENSE") },
      { filename: "jayess_sokol_bindings.c", source: vendor("bindings.c"), compile: true },
    ],
  },
  support: [{ module: "jayess_sokol_raw", source: new URL("../rust/runtime/sokol-raw.rs", import.meta.url) }],
};
const native = (symbol, parameterTypes = [], returnType = "null") => ({
  rustPath: `crate::jayess_sokol_raw::${symbol}`, parameterTypes, returnType, dependency: cc,
});
const size = { projectedFields: ["width", "height"].map((name) => ({ name, type: "number" })) };

export const rawSokolBuiltins = new Map([
  ["sdkInfo", native("info", [], recordType([["revision", "string"], ["license", "string"]]))],
  ["sgSetup", native("setup")],
  ["sgQueryBackend", native("backend", [], "string")],
  ["sgMakeBuffer", native("make_buffer", ["number"], "number")],
  ["sgBufferValid", native("buffer_valid", ["number"], "boolean")],
  ["sgDestroyBuffer", native("destroy_buffer", ["number"])],
  ["sgBeginPass", native("begin_pass", [size])],
  ["sgEndPass", native("end_pass")],
  ["sgCommit", native("commit")],
  ["sgShutdown", native("shutdown")],
]);
