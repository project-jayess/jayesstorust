import { expressHandlerParameters, expressNext } from "../stdlib/express-handlers.js";
import { emitLocalAwait } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { convertValue } from "./emit-union.js";
import { stringLiteral } from "./value-types.js";

function action(value, signature, error) {
  if (signature === "expressBodyParser") return `crate::ExpressAction::Parse(${value})`;
  if (signature === "expressMiddleware") return `crate::ExpressAction::Middleware(${value})`;
  const names = error ? ['error.expect("Express error handler needs an error")', "request", "response"] : ["request", "response"];
  const provided = error ? ["string", ...expressHandlerParameters] : expressHandlerParameters;
  const explicitNext = signature.parameters.length > provided.length;
  const args = names.map((name, index) => convertValue(name, provided[index], signature.parameters[index]));
  if (explicitNext) args.push(convertValue("next", expressNext, signature.parameters.at(-1)));
  const call = `handler(${args.join(", ")})`;
  const invoke = signature.result?.kind === "asyncTask" ? emitLocalAwait(call, "express handler") : call;
  return `{
    let handler = ${value};
    let callback: crate::ExpressHandler = std::rc::Rc::new(move |request, response, error| -> crate::ExpressFuture {
      let handler = handler.clone();
      Box::pin(async move {
        ${explicitNext ? `let requested = std::rc::Rc::new(std::cell::Cell::new(false));
          let marker = requested.clone();
          let next: std::rc::Rc<dyn Fn() -> ()> = std::rc::Rc::new(move || marker.set(true));` : ""}
        let _ = ${invoke};
        ${explicitNext ? "if requested.get() { crate::ExpressFlow::Continue } else { crate::ExpressFlow::Stop }"
          : "crate::ExpressFlow::Automatic"}
      })
    });
    crate::ExpressAction::Callback(callback)
  }`;
}

function scoped(name, args, types) {
  const router = types.at(-1) === "expressRouter";
  const error = name === "onError";
  const path = args.length === 2 ? args[0] : stringLiteral("/");
  const handler = args.at(-1);
  const value = router ? handler : action(handler, types.at(-1), error);
  const kind = router ? "Mount" : error ? "Error" : "Middleware";
  return `let path = ${path}; let handler = ${value};
    let prefix = crate::express_prefix(&path).unwrap_or_else(|| { ${emitThrow('"Invalid Express mount path"')} });
    ${router ? `if std::rc::Rc::ptr_eq(&app, &handler) { ${emitThrow('"Cannot mount a router on itself"')} }
      let handler = handler.layers.borrow().clone().into();` : ""}
    let layer = crate::ExpressLayer::${kind}(prefix, handler);`;
}

function route(name, args, types) {
  const method = name === "route" ? args[0] : stringLiteral(name.toUpperCase());
  const index = name === "route" ? 1 : 0;
  const handlers = args.slice(index + 1).map((handler, offset) => action(handler, types[index + 1 + offset], false));
  return `let method = ${method}; let path = ${args[index]}; let handlers = vec![${handlers.join(", ")}];
    let method = method.to_ascii_uppercase();
    let pattern = crate::ExpressPattern::parse(&method, &path).unwrap_or_else(|| { ${emitThrow('"Invalid Express route method or path"')} });
    let layer = crate::ExpressLayer::Route(method, pattern, handlers);`;
}

export function emitExpressLayer(name, [receiver, ...args], [, ...types]) {
  const setup = name === "use" || name === "onError" ? scoped(name, args, types) : route(name, args, types);
  return `{
    let app = ${receiver}; ${setup}
    if app.running() { ${emitThrow('"Cannot register Express handlers while listening"')} }
    app.layers.borrow_mut().push(layer);
  }`;
}
