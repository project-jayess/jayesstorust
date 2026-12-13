import { join } from "jayess:array";
import { copyTreeRuntime, removeTreeRuntime, treePathRuntime } from "../rust/filesystem-tree-runtime.js";
import { walkTreeRuntime } from "../rust/filesystem-walk-runtime.js";

export function runtime_file_trees() {
  return join([treePathRuntime, copyTreeRuntime, removeTreeRuntime, walkTreeRuntime, `
fn file_walk(path: &str) -> io::Result<WorkerValue> {
    walk_file_tree(path).map(|entries| {
        WorkerValue::Sequence(entries.into_iter().map(|entry| {
            WorkerValue::Record(vec![
                ("path".to_owned(), WorkerValue::Text(entry.path)),
                ("relativePath".to_owned(), WorkerValue::Text(entry.relative)),
                ("type".to_owned(), WorkerValue::Text(entry.kind.to_owned())),
            ])
        }).collect())
    })
}
`], "");
}
