import { emitBytesValue } from "./emit-byte-ranges.js";
import { digestAlgorithms } from "./emit-digests.js";
import { emitThrow } from "./emit-exceptions.js";
import { borrowHandle, eraseHandle } from "./opaque-handle.js";

const hashContext = borrowHandle("handle", "std::cell::RefCell<jayess_ring::digest::Context>", "hash");

export function emitHashHandle(operation, [input, bytes]) {
  switch (operation) {
    case "crypto.createHash": {
      const algorithms = Object.entries(digestAlgorithms).map(([name, symbol]) =>
        `"${name}" => &jayess_ring::digest::${symbol},`).join("\n");
      return `{
        let name = ${input};
        let algorithm = match name.as_ref() {
          ${algorithms}
          _ => { ${emitThrow('format!("crypto.createHash: unsupported algorithm {}", name)')} }
        };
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
