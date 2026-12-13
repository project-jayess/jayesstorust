import { join } from "jayess:array";
import { uuidShapeRuntime, uuidV4Runtime } from "../rust/uuid-runtime.js";

export function runtimeUuidShape() {
  return join([uuidShapeRuntime(), `
pub fn uuid_isUuid(args: Vec<V>) -> V {
    V::Bool(uuid_shape(text(&args[0])))
}
`], "");
}

export function runtimeUuidV4(alias) {
  return join([uuidV4Runtime(alias), `
pub fn uuid_v4(_: Vec<V>) -> V {
    V::Text(uuid_random_v4().into())
}
`], "");
}
