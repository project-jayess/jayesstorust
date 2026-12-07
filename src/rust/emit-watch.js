import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { watchSnapshot } from "./watch-snapshot.js";

export function emitWatch(operation, [input, options]) {
  const fail = emitThrow(`format!("${operation}: {}", error)`);
  if (operation === "watch.close") return `{ let watcher = ${input}; watcher.borrow_mut().take(); }`;
  if (operation === "watch.watch") return `{
    ${watchSnapshot}
    let path = ${input};
    ${options === undefined ? "" : `let _ = ${options};`}
    if path.is_empty() { ${emitThrow('"watch.watch: expected a nonempty path"')} }
    let root = std::path::absolute(path.as_ref()).unwrap_or_else(|error| { ${fail} });
    let directory = match std::fs::symlink_metadata(&root) {
      Ok(info) => info.is_dir(),
      Err(error) if error.kind() == std::io::ErrorKind::NotFound => false,
      Err(error) => { ${fail} }
    };
    let entries = snapshot(&root, directory).unwrap_or_else(|error| { ${fail} });
    std::rc::Rc::new(std::cell::RefCell::new(Some((root, directory, entries))))
  }`;
  return `{
    ${watchSnapshot}
    let watcher = ${input};
    let mut watcher = watcher.borrow_mut();
    let Some((root, directory, previous)) = watcher.as_mut() else {
      ${emitThrow('"watch.poll: watcher is closed"')}
    };
    let current = snapshot(root, *directory).unwrap_or_else(|error| { ${fail} });
    let paths: std::collections::BTreeSet<_> = previous.keys().chain(current.keys()).collect();
    let mut events = Vec::new();
    for path in paths {
      let kind = match (previous.get(path), current.get(path)) {
        (None, Some(_)) => "create",
        (Some(_), None) => "remove",
        (Some(old), Some(new)) if old != new => "modify",
        _ => continue,
      };
      events.push(${emitAggregate(["std::rc::Rc::<str>::from(kind)", "std::rc::Rc::<str>::from(path.as_str())"])});
    }
    *previous = current;
    std::rc::Rc::new(events)
  }`;
}
