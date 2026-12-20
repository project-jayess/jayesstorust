import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { stringLiteral } from "./value-types.js";
import { pemRuntime } from "./pem-runtime.js";

export function emitPemBlocks(name, input) {
  const privateKey = name === "privateKeyFromPem";
  const many = name === "trustAnchorsFromPem";
  const container = emitAggregate([
    stringLiteral(privateKey ? "privateKey" : "certificate"), stringLiteral("pem"),
    "std::rc::Rc::<str>::from(block.label)", "std::rc::Rc::<str>::from(block.pem)", emitBytesValue("block.der"),
  ]);
  return `{
    ${pemRuntime}
    let input = ${input};
    let blocks = pem_blocks(&input, ${privateKey}, ${many}).unwrap_or_else(|message| {
      ${emitThrow(`format!("crypto.${name}: {}", message)`)}
    });
    let mut containers = blocks.into_iter().map(|block| ${container});
    ${many ? "std::rc::Rc::new(containers.collect::<Vec<_>>())" : "containers.next().unwrap()"}
  }`;
}
