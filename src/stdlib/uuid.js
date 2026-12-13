import { uuidDependency } from "../rust/uuid-runtime.js";

export { uuidDependency };

export const uuidBuiltins = new Map([
  ["v4", { intrinsic: "uuid.v4", parameterTypes: [], returnType: "string", dependency: uuidDependency }],
  ["isUuid", { intrinsic: "uuid.isUuid", parameterTypes: ["string"], returnType: "boolean" }],
]);
