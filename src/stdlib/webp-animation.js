import { requireType } from "../semantic/check-expression.js";
import { collectionItems } from "../semantic/collection-member.js";
import { recordType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const frame = recordType([["image", "rasterSurface"], ["duration", "number"]]);
const animation = recordType([
  ["width", "number"], ["height", "number"], ["loopCount", "number"], ["frames", sequenceType(frame)],
]);

export function webpAnimationBuiltins(dependencies) {
  const reader = (name, symbol, type) => [name, {
    rustPath: `crate::jayess_skia_webp_animation_read::${symbol}`,
    parameterTypes: [type], returnType: animation, dependencies,
  }];
  const writer = (name, file, options) => {
    const optionIndex = file ? 2 : 1;
    const base = typedIntrinsic(`image.animation.${name}`, optionIndex + Number(options), (types, args, fail) => {
      const frames = collectionItems(types[0])?.flatMap(valueAlternatives);
      if (!frames || !frames.every((item) => item?.kind === "record" && !item.sparse &&
          item.fields.length === 2 && frame.fields.every(([name, type]) => new Map(item.fields).get(name) === type))) {
        fail(args[0], "Animated WebP frames require image and numeric duration fields");
      }
      if (file) requireType(types[1], "string", args[1], "Animation filename", fail);
      if (options) {
        const settings = types[optionIndex];
        if (settings?.kind !== "record" || settings.sparse ||
            !settings.fields.every(([key, type]) => key === "loopCount" && type === "number")) {
          fail(args[optionIndex], "Animated WebP options require an optional numeric loopCount");
        }
      }
      return file ? "boolean" : "bytes";
    });
    return { ...base, resolveIntrinsic(types, args, fail) {
      return { ...base.resolveIntrinsic(types, args, fail), dependencies };
    } };
  };
  return [
    reader("decodeAnimatedWebp", "decode_animated_webp", "bytes"),
    reader("loadAnimatedWebp", "load_animated_webp", "string"),
    ...[["encodeAnimatedWebp", false], ["saveAnimatedWebp", true]].map(([name, file]) => [
      name, { ...writer(name, file, false), overloads: new Map([[file ? 3 : 2, writer(name, file, true)]]) },
    ]),
  ];
}
