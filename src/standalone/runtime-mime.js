import { join } from "jayess:array";
import { mimeRuntime } from "../rust/mime-runtime.js";

export function runtimeMime() {
  return join([mimeRuntime, `
pub fn mime_lookup(args: Vec<V>) -> V { V::text(mime_lookup_path(text(&args[0]))) }
pub fn mime_extension(args: Vec<V>) -> V { V::text(mime_extension_for(text(&args[0]))) }
pub fn mime_isText(args: Vec<V>) -> V { V::Bool(mime_is_text(text(&args[0]))) }
pub fn mime_charset(args: Vec<V>) -> V { V::text(mime_charset_parameter(text(&args[0]))) }
`], "");
}
