import { expressTransportDependencies } from "./express-transport-dependencies.js";
import { uuidDependency } from "./uuid.js";

export const expressMiddlewareOptions = new Map([
  ["cors", [["origin", "*"], ["methods", "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS"],
    ["headers", "Content-Type, Authorization"], ["credentials", false]]],
  ["rateLimit", [["requests", 60], ["windowMillis", 60000], ["maxClients", 4096]]],
  ["session", [["cookieName", "jayess.sid"], ["maxAgeSeconds", 1800], ["maxSessions", 4096], ["secure", false]]],
  ["requestLog", []],
]);

function factory(name, defaults) {
  const target = { intrinsic: `express.middleware.${name}`, parameterTypes: [], returnType: "expressMiddleware",
    dependencies: name === "session" ? [...expressTransportDependencies, uuidDependency] : expressTransportDependencies };
  if (!defaults.length) return target;
  const fields = defaults.map(([name, value]) => ({ name, type: typeof value, default: { kind: typeof value, value } }));
  const withOptions = { ...target, parameterTypes: [{ projectedFields: fields }], resolveIntrinsic([type], [arg], fail) {
    for (const [field] of type.fields) {
      if (!defaults.some(([name]) => name === field)) fail(arg, `Invalid ${name} option '${field}'`);
    }
    return target;
  } };
  return { ...target, overloads: new Map([[1, withOptions]]) };
}

export const expressMiddleware = [...expressMiddlewareOptions].map(([name, defaults]) => [name, factory(name, defaults)]);
