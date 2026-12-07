import { iterationPlan } from "../semantic/check-iteration.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitHttpShortcut } from "./emit-http-shortcuts.js";
import { emitAggregate } from "./emit-object.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { findHttpRoute } from "./emit-http-route-match.js";
import { normalizeHttpHandler } from "./emit-http-handler.js";

export function emitHttpRouting(operation, args, types) {
  const [first, second, third] = args;
  if (operation === "http.routing.route") return emitRoute(args, types[2]);
  if (operation === "http.routing.router") {
    const plan = iterationPlan("of", types[0]);
    return plan.iteration.types?.length === 0
      ? `{ let _ = ${first}; std::rc::Rc::new(Vec::new()) }`
      : `{ let routes = ${first};
        std::rc::Rc::new((${emitValueIterator("routes", plan.iteration, plan.element)}).collect::<Vec<_>>())
      }`;
  }
  const setup = `let routes = ${first}; let request = ${second};`;
  if (operation === "http.routing.match") return `{ ${setup} ${findHttpRoute}.map(|(route, _)| route) }`;
  return `{ ${setup} let response = ${third};
    if let Some((route, params)) = ${findHttpRoute} {
      let handler = route.borrow().2.clone();
      let routed = {
        let input = request.borrow();
        ${emitAggregate(["input.0.clone()", "input.1.clone()", "input.2.clone()", "input.3.clone()",
          "std::rc::Rc::new(std::cell::RefCell::new(params))"])}
      };
      handler(routed, response);
    } else {
      ${emitHttpShortcut("http.send.notFound", ["response"])}
    }
  }`;
}

function emitRoute([method, path, handler], signature) {
  const invalid = emitThrow('"http.route: invalid method or path pattern"');
  return `{
    let method = ${method}; let path = ${path}; let handler = ${handler};
    if method.is_empty() || !method.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
      || !path.starts_with('/') || path.contains(['?', '#']) { ${invalid} }
    let mut parameters = std::collections::BTreeSet::new();
    for name in path.split('/').filter_map(|segment| segment.strip_prefix(':')) {
      if name.is_empty() || !name.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'_')
        || !parameters.insert(name) { ${invalid} }
    }
    let callback = ${normalizeHttpHandler("handler", signature, "http.handle")};
    ${emitAggregate(["method", "path", "callback"])}
  }`;
}
