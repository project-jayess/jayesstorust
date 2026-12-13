export function filePathOperations() {
  return [
    { name: "exists", operation: "Exists", result: "boolean", paths: 1, options: false },
    { name: "createDirectory", operation: "CreateDirectory", result: "null", paths: 1, options: false },
    { name: "createDirectories", operation: "CreateDirectories", result: "null", paths: 1, options: false },
    { name: "list", operation: "List", result: "array", paths: 1, options: false },
    { name: "stat", operation: "Stat", result: "record", paths: 1, options: false },
    { name: "lstat", operation: "LinkStat", result: "record", paths: 1, options: false },
    { name: "realPath", operation: "RealPath", result: "string", paths: 1, options: false },
    { name: "readLink", operation: "ReadLink", result: "string", paths: 1, options: false },
    { name: "rename", operation: "Rename", result: "null", paths: 2, options: false },
    { name: "copy", operation: "Copy", result: "null", paths: 2, options: false },
    { name: "remove", operation: "Remove", result: "null", paths: 1, options: false },
    { name: "walk", operation: "Walk", result: "sequence", paths: 1, options: true },
    { name: "copyRecursive", operation: "CopyTree", result: "null", paths: 2, options: true },
    { name: "removeRecursive", operation: "RemoveTree", result: "number", paths: 1, options: true },
  ];
}
