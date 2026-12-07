import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { readField } from "./emit-object.js";
import { matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";

export function emitWebpAnimation(operation, [frames, second, third], [type, secondType, thirdType]) {
  const file = operation === "image.animation.saveAnimatedWebp";
  const options = file ? third : second;
  const optionsType = file ? thirdType : secondType;
  const loopIndex = optionsType?.fields.findIndex(([name]) => name === "loopCount") ?? -1;
  const loops = loopIndex < 0 ? "0.0_f64" : readField("options", { index: loopIndex, type: "number" });
  const plan = iterationPlan("of", type);
  const frame = (source, type) => {
    const value = (name) => {
      const index = type.fields.findIndex(([key]) => key === name);
      return readField(source, { index, type: type.fields[index][1] });
    };
    return `(${value("image")}, ${value("duration")})`;
  };
  const item = isUnionType(plan.element) ? matchUnion("item", plan.element, "entry", frame)
    : plan.iteration.types?.length === 0 ? "" : frame("item", plan.element);
  const collect = item
    ? `(${emitValueIterator("frames", plan.iteration, plan.element)}).map(|item| ${item}).collect()`
    : "Vec::new()";
  const symbol = file ? "save_animated_webp" : "encode_animated_webp";
  return `{
    let frames = ${frames};
    ${file ? `let path = ${second};` : ""}
    ${options === undefined ? "" : `let options = ${options};`}
    let frames = ${collect};
    crate::jayess_skia_webp_animation_write::${symbol}(frames, ${file ? "path, " : ""}${loops})
  }`;
}
