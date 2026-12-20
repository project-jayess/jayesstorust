import { join } from "jayess:array";
import { compressionRuntime } from "../rust/compression-runtime.js";

export function runtimeCompress() {
  return join([compressionRuntime, `
fn compress_decode(input: &V, gzip: bool, operation: &str) -> V {
    let output = compress_inflate_data(&borrow_bytes(input), gzip)
        .unwrap_or_else(|message| fault(&format!("compress.{operation}: {message}")));
    V::bytes(output)
}

pub fn compress_deflate(args: Vec<V>) -> V { V::bytes(compress_deflate_data(&borrow_bytes(&args[0]), false)) }
pub fn compress_gzip(args: Vec<V>) -> V { V::bytes(compress_deflate_data(&borrow_bytes(&args[0]), true)) }
pub fn compress_inflate(args: Vec<V>) -> V { compress_decode(&args[0], false, "inflate") }
pub fn compress_gunzip(args: Vec<V>) -> V { compress_decode(&args[0], true, "gunzip") }
`], "");
}
