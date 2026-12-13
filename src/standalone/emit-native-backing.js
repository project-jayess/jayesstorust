import { join, mutable, push } from "jayess:array";
import { byteBacking, usesByteBacking } from "./emit-native-byte-backing.js";
import { nativeView, nativeViewDepth, usesExclusiveView } from "./emit-native-view.js";

function borrowed(name, exclusive) {
  return join([exclusive ? "&mut " : "&", name], "");
}

function binding(name, input, exclusive) {
  return join([exclusive ? "    let mut " : "    let ", name, " = ", input, ";\n"], "");
}

export function stageNativeView(shape, input, position) {
  const bytes = usesByteBacking(shape);
  var exclusive = usesExclusiveView(shape);
  var storage = join(["backing_", position], "");
  const setup = mutable([""]);
  if (bytes) {
    const holders = join(["holders_", position], "");
    push(setup, binding(holders, input, false));
    push(setup, binding(storage, byteBacking(shape, borrowed(holders, false)), exclusive));
  } else {
    push(setup, binding(storage, input, false));
  }
  // An outer shared reference needs its projected collection in a named local.
  var depth = nativeViewDepth(shape) - (bytes ? 1 : 2);
  while (depth >= 0) {
    const layer = join(["view_", position, "_", depth], "");
    push(setup, binding(layer, nativeView(shape, borrowed(storage, exclusive), exclusive, depth), false));
    storage = layer;
    exclusive = false;
    depth = depth - 1;
  }
  return { setup: join(setup, ""), value: nativeView(shape, borrowed(storage, exclusive), exclusive, -1) };
}
