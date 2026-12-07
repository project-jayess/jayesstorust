import { jayessRustReturnType, jayessRustType } from "../modules/rust-abi-types.js";
import { rustOptionLayout } from "../modules/rust-option-type.js";
import { emitAggregate } from "./emit-object.js";

export function prepareRustOptionArgument(inner, value, setup, lifted, prepare) {
  if (rustOptionLayout(jayessRustType(inner)).slot) {
    const tuple = prepare(`Option<(${inner},)>`, value, setup, lifted);
    const unbox = (option) => `${option}.map(|(payload,)| payload)`;
    return lifted ? `(${tuple}).map(|option| ${unbox("option")})` : unbox(`(${tuple})`);
  }
  if (!lifted) return prepare(inner, value, setup, true);
  const flattened = `${value}_inner`;
  setup.push(`let ${flattened} = ${value}.as_ref().and_then(|inner| inner.as_ref()).cloned();`);
  const converted = prepare(inner, flattened, setup, true);
  return `if ${value}.is_some() { Some(${converted}) } else { None }`;
}

export function emitRustOptionResult(inner, call, borrowed, resultValue) {
  const mapped = resultValue(inner, "value", borrowed);
  const { slot } = rustOptionLayout(jayessRustReturnType(inner, borrowed));
  const payload = slot ? emitAggregate([mapped]) : mapped;
  if (!borrowed && payload === "value") return call;
  return `(${call})${borrowed ? ".as_ref()" : ""}.map(|value| ${payload})`;
}
