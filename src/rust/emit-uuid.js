import { uuidDependency, uuidShapeRuntime, uuidV4Runtime } from "./uuid-runtime.js";

export function emitUuid(operation, [input]) {
  if (operation === "uuid.v4") {
    return `{ ${uuidV4Runtime(uuidDependency.alias)} std::rc::Rc::<str>::from(uuid_random_v4()) }`;
  }
  if (operation !== "uuid.isUuid") throw new TypeError(`Unsupported UUID intrinsic: ${operation}`);
  return `{ ${uuidShapeRuntime()} uuid_shape(&${input}) }`;
}
