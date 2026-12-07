import { emitFormatPath, emitParsePath } from "./emit-path-parts.js";
import { emitPathComposition, emitPathResolution } from "./emit-path-resolution.js";

const text = (code) => `std::rc::Rc::<str>::from(${code})`;

const normalize = `|path: &std::path::Path| {
  use std::path::Component;
  let mut normalized = std::path::PathBuf::new();
  for component in path.components() {
    match component {
      Component::CurDir => {},
      Component::ParentDir => match normalized.components().next_back() {
        Some(Component::Normal(_)) => { normalized.pop(); },
        _ if !normalized.has_root() => normalized.push(".."),
        _ => {},
      },
      part => normalized.push(part.as_os_str()),
    }
  }
  if normalized.as_os_str().is_empty() { normalized.push("."); }
  normalized
}`;

export function emitPath(operation, args) {
  const path = `std::path::Path::new(&*(${args[0]}))`;
  const normalizeText = (value) => text(`(${normalize})(${value}).to_string_lossy().into_owned()`);
  switch (operation) {
    case "path.parse":
      return emitParsePath(args[0]);
    case "path.format":
      return emitFormatPath(args[0]);
    case "path.join":
      return `{ ${emitPathComposition(args)} ${normalizeText("&path")} }`;
    case "path.resolve":
    case "path.relative":
      return emitPathResolution(operation, args, normalize);
    case "path.normalize":
      return normalizeText(path);
    case "path.dirname":
      return `{ let value = ${args[0]}; let path = std::path::Path::new(&*value);
        let parent = path.parent().filter(|value| !value.as_os_str().is_empty())
          .unwrap_or_else(|| if path.has_root() { path } else { std::path::Path::new(".") });
        ${text("parent.to_string_lossy().into_owned()")} }`;
    case "path.basename":
      return text(`${path}.file_name().unwrap_or_default().to_string_lossy().into_owned()`);
    case "path.extname":
      return text(`${path}.extension().map(|ext| format!(".{}", ext.to_string_lossy())).unwrap_or_default()`);
    case "path.isAbsolute":
      return `${path}.is_absolute()`;
    case "path.separator":
      return text("std::path::MAIN_SEPARATOR_STR");
    case "path.delimiter":
      return text('if cfg!(windows) { ";" } else { ":" }');
    default:
      throw new TypeError(`Unsupported path intrinsic: ${operation}`);
  }
}
