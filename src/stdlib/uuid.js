export const uuidDependency = {
  name: "uuid", alias: "jayess_uuid", location: { version: "=1.18.1", features: ["v4"] },
};

export const uuidBuiltins = new Map([
  ["v4", { intrinsic: "uuid.v4", parameterTypes: [], returnType: "string", dependency: uuidDependency }],
  ["isUuid", { intrinsic: "uuid.isUuid", parameterTypes: ["string"], returnType: "boolean" }],
]);
