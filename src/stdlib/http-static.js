import { canAssign, nullable } from "../semantic/value-types.js";
import { requireType } from "../semantic/check-expression.js";
import { storedHttpHandler } from "./http-handler.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

import { capStdDependency as dependency } from "./cap-std-dependency.js";

function serveStatic(arity) {
  const base = typedIntrinsic("http.serveStatic", arity, ([root, options], args, fail) => {
    requireType(root, "string", args[0], "Static roots", fail);
    if (arity === 2) {
      if (options?.kind !== "record" || options.sparse) fail(args[1], "Static options require a fixed object");
      for (const [name, field] of options.fields) {
        if (name === "index" && field === "string") continue;
        if (name === "cacheControl" && canAssign(field, nullable("string"))) continue;
        fail(args[1], `Invalid static option '${name}'`);
      }
    }
    return storedHttpHandler;
  });
  return { ...base, resolveIntrinsic(types, args, fail) {
    return { ...base.resolveIntrinsic(types, args, fail), dependency };
  } };
}

const serve = { ...serveStatic(1), overloads: new Map([[2, serveStatic(2)]]) };
export const httpStaticBuiltins = [["serveStatic", serve], ["serveFiles", serve]];
