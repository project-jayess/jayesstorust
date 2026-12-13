import { sceneListener } from "../stdlib/scene-events.js";
import { isFunctionType, isNullableType, nullable, sameType } from "./value-types.js";

export function checkSceneListener(callback, check, fail) {
  const expected = { ...sceneListener, allowParameterPrefix: true };
  const actual = check(callback, expected);
  if (actual === "null") return "null";
  const optional = isNullableType(actual);
  const present = optional ? actual.inner : actual;
  if (!isFunctionType(present) || present.variadic || present.parameters.length > expected.parameters.length
    || present.parameters.some((type, index) => !sameType(type, expected.parameters[index]))
    || present.result !== "null" || present.throws !== undefined) {
    fail(callback, "Scene handler props require a callback accepting (event, surface) or a prefix and returning null");
  }
  if (!present.storageSafe) fail(callback, "Scene handler props require cycle-safe captures");
  return optional ? nullable(sceneListener) : sceneListener;
}
