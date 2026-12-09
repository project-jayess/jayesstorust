import { join } from "jayess:array";
import { get, has, keys } from "jayess:object";
import { stringify } from "jayess:json";
import { pointsKey } from "./base.js";

export function checkFields(instance) {
  var ordered = "";
  for (const key in instance) { ordered = `${ordered}/${key}`; }
  if (ordered !== `/${pointsKey}/initial/score-extra`) { return false; }
  const { [pointsKey]: points, ...rest } = instance;
  if (points !== 19 || has(rest, pointsKey) || get(rest, "score-extra") !== 23) { return false; }
  if (join(keys(instance), ",") !== `initial,score-extra,${pointsKey}`) { return false; }
  const initial = pointsKey === "score-points" ? 19 : 0;
  return stringify(instance) === `{${stringify(pointsKey)}:19,"initial":${initial},"score-extra":23}`;
}
