import { emitAggregate } from "./emit-object.js";
import { treePathRuntime } from "./filesystem-tree-runtime.js";
import { walkTreeRuntime } from "./filesystem-walk-runtime.js";

export function emitFilesystemWalk(path, options, complete) {
  return `{
    let path = ${path};
    ${options === undefined ? "" : `let _ = ${options};`}
    ${treePathRuntime}
    ${walkTreeRuntime}
    let entries = ${complete("walk_file_tree(&path)")};
    std::rc::Rc::new(entries.into_iter().map(|entry|
      ${emitAggregate(["path", "relative", "kind"].map((field) => `std::rc::Rc::<str>::from(entry.${field})`))}
    ).collect::<Vec<_>>())
  }`;
}
