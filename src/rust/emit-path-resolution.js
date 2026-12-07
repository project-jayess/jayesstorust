import { emitThrow } from "./emit-exceptions.js";

export function emitPathComposition(args) {
  const parts = args.map((part) => `path.push(&*(${part}));`).join(" ");
  return `let mut path = std::path::PathBuf::new(); ${parts}`;
}

export function emitPathResolution(operation, args, normalize) {
  const absolute = `let normalize = ${normalize};
    let absolute = |path: &std::path::Path| {
      let path = if path.as_os_str().is_empty() { std::path::Path::new(".") } else { path };
      let resolved = std::path::absolute(path).unwrap_or_else(|error| {
        ${emitThrow(`format!("${operation}: {}", error)`)}
      });
      normalize(&resolved)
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
    let from = absolute(std::path::Path::new(&*from));
    let to = absolute(std::path::Path::new(&*to));
    let result = if from.components().next() != to.components().next() {
      to
    } else {
      let common = from.components().zip(to.components()).take_while(|(left, right)| left == right).count();
      let mut relative = std::path::PathBuf::new();
      for _ in from.components().skip(common) { relative.push(".."); }
      relative.extend(to.components().skip(common));
      relative
    };
    ${text("result")}
  }`;
}
