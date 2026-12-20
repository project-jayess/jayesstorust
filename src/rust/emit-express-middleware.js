import { expressMiddlewareOptions } from "../stdlib/express-middleware.js";
import { emitThrow } from "./emit-exceptions.js";
import { stringLiteral } from "./value-types.js";

const names = {
  cors: ["Cors", "ExpressCors", ["&settings.0", "&settings.1", "&settings.2", "settings.3"]],
  rateLimit: ["RateLimit", "ExpressRateLimit", ["settings.0", "settings.1", "settings.2"]],
  session: ["Session", "ExpressSessions", ["&settings.0", "settings.1", "settings.2", "settings.3",
    "|| jayess_uuid::Uuid::new_v4().to_string()"]],
};

function literal(value) {
  if (typeof value === "string") return stringLiteral(value);
  return typeof value === "number" ? `${value}.0_f64` : String(value);
}

export function emitExpressMiddleware(name, [options]) {
  if (name === "requestLog") return "crate::ExpressMiddleware::RequestLog";
  const [variant, implementation, parameters] = names[name];
  const defaults = expressMiddlewareOptions.get(name).map(([, value]) => literal(value));
  const call = `crate::${implementation}::new(${parameters.join(", ")}).unwrap_or_else(|| { ${emitThrow(`"Invalid Express ${name} options"`)} })`;
  const middleware = name === "cors" ? call : `std::rc::Rc::new(std::cell::RefCell::new(${call}))`;
  return `{ let settings = ${options ?? `(${defaults.join(", ")})`}; crate::ExpressMiddleware::${variant}(${middleware}) }`;
}
