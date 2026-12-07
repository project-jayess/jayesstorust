import { rustTypeBoundaries } from "./rust-type-boundaries.js";

const functionStart = /^\s+(?:const\s+)?fn\s+(?:r#)?([A-Za-z_][A-Za-z_0-9]*)\s*/u;
const signatureTail = /^(?:<([^<>]*)>\s*)?\(([\s\S]*?)\)\s*(?:->\s*([\s\S]+?))?(?:\s+where\s+([\s\S]+?))?\s*$/u;

export function rustFunctionSignature(source) {
  const start = functionStart.exec(source);
  if (!start) return undefined;
  const rest = source.slice(start[0].length);
  for (const { 0: token, index } of rustTypeBoundaries(rest)) {
    if (token === ";" || token === "}") return undefined;
    if (token !== "{") continue;
    const signature = signatureTail.exec(rest.slice(0, index));
    if (!signature) return undefined;
    const [, generics, argumentsText, resultText, whereClause] = signature;
    return { name: start[1], generics, argumentsText, resultText, whereClause };
  }
}
