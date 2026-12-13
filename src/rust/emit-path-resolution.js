import { emitThrow } from "./emit-exceptions.js";
import { normalizePath, relativePath } from "./path-lexical-runtime.js";

export function emitPathComposition(args) {
  const parts = args.map((part) => `path.push(&*(${part}));`).join(" ");
  return `let mut path = std::path::PathBuf::new(); ${parts}`;
}

export function emitPathResolution(operation, args) {
  const absolute = `${normalizePath}
    let absolute = |path: &std::path::Path| {
      let path = if path.as_os_str().is_empty() { std::path::Path::new(".") } else { path };
      let resolved = std::path::absolute(path).unwrap_or_else(|error| {
        ${emitThrow(`format!("${operation}: {}", error)`)}
      });
      jayess_normalize_path(&resolved)
    };`;
  const text = (value) => `std::rc::Rc::<str>::from(${value}.to_str().unwrap_or_else(|| {
    ${emitThrow(`"${operation}: path is not UTF-8"`)}
  }))`;
  if (operation === "path.resolve") {
    return `{ ${emitPathComposition(args)} ${absolute} ${text("absolute(&path)")} }`;
  }
  return `{
    let from = ${args[0]};
    let to = ${args[1]};
    ${absolute}
    ${relativePath}
    let from = absolute(std::path::Path::new(&*from));
    let to = absolute(std::path::Path::new(&*to));
    let result = jayess_relative_path(&from, &to);
    ${text("result")}
  }`;
}
