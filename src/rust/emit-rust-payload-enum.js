import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { quotedString } from "./value-types.js";

export function prepareRustPayloadEnumArgument(definition, value, setup, lifted, prepare) {
  const { path, name, variants, emptyVariant } = definition;
  const layout = `(${variants.map(({ payload }) => `Option<(${payload},)>,`).join("")})`;
  const converted = prepare(layout, value, setup, lifted);
  const pattern = (selected) => `(${variants.map((_, index) => index === selected ? "Some((value,))," : "None,").join(" ")})`;
  const arms = variants.map(({ tag }, index) => `${pattern(index)} => ${path}::${tag}(value),`);
  if (emptyVariant) arms.push(`${pattern(-1)} => ${path}::${emptyVariant},`);
  const error = `${name} requires ${emptyVariant ? "at most" : "exactly"} one present variant`;
  arms.push(`_ => { ${emitThrow(quotedString(error))} },`);
  const decode = (source) => `match ${source} { ${arms.join(" ")} }`;
  return lifted ? `(${converted}).map(|slots| ${decode("slots")})` : decode(converted);
}

export function emitRustPayloadEnumResult(definition, call, borrowed, resultValue) {
  const { path, variants, emptyVariant } = definition;
  const shared = borrowed || definition.borrowed;
  const slots = (selected, value) => emitAggregate(variants.map((_, index) => index === selected ? value : "None"));
  const arms = variants.map(({ tag, payload }, index) => {
    const value = resultValue(payload, "value", shared);
    return `${path}::${tag}(value) => ${slots(index, `Some(${emitAggregate([value])})`)},`;
  });
  if (emptyVariant) arms.push(`${path}::${emptyVariant} => ${slots(-1)},`);
  return `match ${call} { ${arms.join(" ")} }`;
}
