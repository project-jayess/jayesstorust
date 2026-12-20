import { emitBytesValue } from "./emit-byte-ranges.js";
import { ringDigestRuntime } from "./ring-digest-runtime.js";
import { emitThrow } from "./emit-exceptions.js";
import { borrowHandle, eraseHandle } from "./opaque-handle.js";

const hashContext = borrowHandle("handle", "std::cell::RefCell<jayess_ring::digest::Context>", "hash");

export function emitHashHandle(operation, [input, bytes]) {
  switch (operation) {
    case "crypto.createHash": {
      return `{
        ${ringDigestRuntime}
        let name = ${input};
        let algorithm = ring_digest_algorithm(&name).unwrap_or_else(|| {
          ${emitThrow('format!("crypto.createHash: unsupported algorithm {}", name)')}
        });
        ${eraseHandle("std::cell::RefCell::new(jayess_ring::digest::Context::new(algorithm))")}
      }`;
    }
    case "crypto.updateHash":
      return `{
        let handle = ${input};
        let bytes = ${bytes};
        ${hashContext}.borrow_mut().update(&bytes.borrow());
        handle
      }`;
    case "crypto.digestHash":
      return `{
        let handle = ${input};
        let context = ${hashContext}.borrow().clone();
        ${emitBytesValue("context.finish().as_ref().to_vec()")}
      }`;
    default:
      return undefined;
  }
}
