import { join } from "jayess:array";

function operation(name, minimum, maximum = null) {
  return { name, minimum, maximum: maximum ?? minimum };
}

function lookup(prefix, name, operations) {
  for (const entry of operations) {
    if (entry.name === name) {
      return { target: join(["runtime::", prefix, "_", name], ""),
        minimum: entry.minimum, maximum: entry.maximum };
    }
  }
  return { target: "", minimum: 0, maximum: -1 };
}

export function builtin(moduleName, name) {
  if (moduleName === "jayess:array") {
    return lookup("array", name, [operation("mutable", 1), operation("push", 2), operation("pop", 1),
      operation("get", 2), operation("length", 1), operation("join", 1, 2)]);
  }
  if (moduleName === "jayess:string") {
    return lookup("string", name, [operation("includes", 2), operation("split", 2), operation("startsWith", 2),
      operation("endsWith", 2), operation("slice", 2, 3), operation("replaceAll", 3), operation("toLower", 1)]);
  }
  if (moduleName === "jayess:json") {
    return lookup("json", name, [operation("parse", 1), operation("kind", 1), operation("get", 2),
      operation("asString", 1), operation("asBoolean", 1), operation("items", 1), operation("keys", 1)]);
  }
  if (moduleName === "jayess:fs") {
    return lookup("fs", name, [operation("readTextSync", 1), operation("writeNewTextSync", 2),
      operation("createDirectoriesSync", 1), operation("statSync", 1), operation("lstatSync", 1),
      operation("realPathSync", 1), operation("listSync", 1)]);
  }
  if (moduleName === "jayess:path") {
    return lookup("path", name, [operation("join", 0, -1), operation("dirname", 1),
      operation("resolve", 0, -1), operation("isAbsolute", 1), operation("extname", 1), operation("parse", 1)]);
  }
  if (moduleName === "jayess:stream") { return lookup("stream", name, [operation("copySync", 2, 3)]); }
  if (moduleName === "jayess:number") { return lookup("number", name, [operation("parseFloat", 1)]); }
  if (moduleName === "jayess:process") { return lookup("process", name, [operation("argv", 0)]); }
  if (moduleName === "jayess:console") { return lookup("console", name, [operation("print", 1), operation("error", 1)]); }
  if (moduleName === "jayess:subprocess") { return lookup("subprocess", name, [operation("runSync", 2)]); }
  return { target: "", minimum: 0, maximum: -1 };
}
