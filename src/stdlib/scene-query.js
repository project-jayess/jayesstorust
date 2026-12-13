import { nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { stringDictionary } from "./string-dictionary.js";

const element = recordType([["id", "string"], ["tag", "string"], ["attributes", stringDictionary]]);
const bounds = recordType(["x", "y", "width", "height"].map((name) => [name, "number"]));
const runtime = (name) => ({
  module: `jayess_${name.replaceAll("-", "_")}`,
  source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
});
export const sceneQuerySupport = [runtime("scene-query")];

export function sceneQueryBuiltins(dependencies) {
  const query = (symbol, parameters, returnType) => ({
    rustPath: `crate::jayess_scene_query::${symbol}`,
    parameterTypes: ["rasterSurface", ...parameters],
    returnType, dependencies, runtimeSupport: sceneQuerySupport,
  });
  const point = ["number", "number"];
  return [
    ["findElement", query("find_element", ["string"], nullable(element))],
    ["elementBounds", query("element_bounds", ["string"], nullable(bounds))],
    ["hitElement", query("hit_element", point, nullable(element))],
    ["hitElements", query("hit_elements", point, sequenceType(element))],
  ];
}
