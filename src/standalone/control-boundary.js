import { get, join, length, mutable } from "jayess:array";

export function controlBoundaries() {
  return mutable([-1]);
}

export function protectedDepth(state) {
  return get(state.boundaries, length(state.boundaries) - 1) ?? -1;
}

export function returnStatement(state, value) {
  const result = protectedDepth(state) >= 0 ? join(["runtime::Flow::Return(", value, ")"], "") : value;
  return join(["return ", result, ";\n"], "");
}
