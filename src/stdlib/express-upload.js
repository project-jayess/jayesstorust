import { expressTransportDependencies } from "./express-transport-dependencies.js";
import { uuidDependency } from "./uuid.js";

export const multipartDependency = { name: "multer", alias: "jayess_multer", location: { version: "=3.1.0", "default-features": false } };
export const multipartStreamDependency = { name: "futures-core", alias: "jayess_futures_core", location: { version: "=0.3.34" } };

export const uploadDefaults = [["maxFiles", 8], ["maxFileBytes", 8 * 1024 * 1024], ["maxFieldBytes", 65536]];

const upload = { intrinsic: "express.multipart", parameterTypes: ["string"], returnType: "expressUploads",
  dependencies: [...expressTransportDependencies, uuidDependency, multipartDependency, multipartStreamDependency] };
const projected = uploadDefaults.map(([name, value]) => ({ name, type: "number", default: { kind: "number", value } }));

export const expressUpload = { ...upload, overloads: new Map([[2, {
  ...upload, parameterTypes: ["string", { projectedFields: projected }], resolveIntrinsic([, type], [, arg], fail) {
    for (const [field] of type.fields) {
      if (!uploadDefaults.some(([name]) => name === field)) fail(arg, `Invalid Express multipart option '${field}'`);
    }
    return upload;
  },
}]]) };
