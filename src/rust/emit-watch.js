import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { watchRuntime } from "./watch-snapshot.js";

export function emitWatch(operation, [input, options]) {
  const fail = emitThrow(`format!("${operation}: {}", error)`);
  if (operation === "watch.close") return `{ let watcher = ${input}; watcher.borrow_mut().take(); }`;
  if (operation === "watch.watch") return `{
    ${watchRuntime}
    let path = ${input};
    ${options === undefined ? "" : `let _ = ${options};`}
    let state = watch_open(&path).unwrap_or_else(|error| { ${fail} });
    std::rc::Rc::new(std::cell::RefCell::new(Some(state)))
  }`;
  return `{
    ${watchRuntime}
    let watcher = ${input};
    let changes = watch_changes(&mut watcher.borrow_mut()).unwrap_or_else(|error| { ${fail} });
    std::rc::Rc::new(changes.into_iter().map(|(kind, path)|
      ${emitAggregate(["std::rc::Rc::<str>::from(kind)", "std::rc::Rc::<str>::from(path)"])}
    ).collect::<Vec<_>>())
  }`;
}
