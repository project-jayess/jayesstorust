import { emitDeferredTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitEncoding } from "./emit-encoding.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitStream } from "./emit-stream.js";
import { emitReadChunkSize } from "./emit-stream-size.js";

export const digestAlgorithms = { sha1: "SHA1_FOR_LEGACY_USE_ONLY", sha256: "SHA256", sha512: "SHA512" };

export function emitDigest(operation, args, [type]) {
  const name = operation.split(".").at(-1);
  const algorithm = `&jayess_ring::digest::${digestAlgorithms[name.toLowerCase().match(/sha(?:256|512|1)/u)[0]]}`;
  if (name.startsWith("stream")) {
    return emitDeferredTask(args, ([input, chunk]) => streamDigest(operation, input, chunk, type, algorithm));
  }
  if (operation.startsWith("deferred.")) {
    return emitDeferredTask(args, (values) => emitDigest(operation.slice("deferred.".length), values, [type]));
  }
  const [input] = args;
  const file = name.endsWith("FileSync");
  const text = name.endsWith("Text") || name.endsWith("TextFileSync");
  const source = file ? emitFilesystem(text ? "fs.readTextSync" : "fs.readBytesSync", [input], operation) : input;
  const digest = `jayess_ring::digest::digest(${algorithm}, ${text ? "source.as_bytes()" : "&source.borrow()"})`;
  const bytes = emitBytesValue("digest.as_ref().to_vec()");
  const output = operation.startsWith("crypto.") ? bytes : emitEncoding("encoding.hexEncode", bytes);
  return `{ let source = ${source}; let digest = ${digest}; ${output} }`;
}

function streamDigest(operation, input, chunk, type, algorithm) {
  const read = emitStream("stream.readChunkSync", ["input.clone()", "size.min(65536.0)"], type);
  return `{
    let input = ${input};
    ${emitReadChunkSize(chunk, operation)}
    let mut context = jayess_ring::digest::Context::new(${algorithm});
    loop {
      let bytes = ${read};
      let bytes = bytes.borrow();
      if bytes.is_empty() { break; }
      context.update(&bytes);
    }
    ${emitEncoding("encoding.hexEncode", emitBytesValue("context.finish().as_ref().to_vec()"))}
  }`;
}
