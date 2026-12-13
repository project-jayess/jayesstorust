import { copyTreeRuntime, removeTreeRuntime, treePathRuntime } from "./filesystem-tree-runtime.js";

export function emitFilesystemTree(operation, args, complete) {
  const copy = operation === "fs.copyRecursiveSync";
  const [source, destination, options] = args;
  const option = copy ? options : destination;
  return `{
    let source = ${source};
    ${copy ? `let destination = ${destination};` : ""}
    ${option === undefined ? "" : `let _ = ${option};`}
    ${treePathRuntime}
    ${copy ? copyTreeRuntime : removeTreeRuntime}
    ${complete(copy ? "copy_file_tree(&source, &destination)" : "remove_file_tree(&source)")}
  }`;
}
