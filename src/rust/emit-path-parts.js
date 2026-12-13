import { emitAggregate } from "./emit-object.js";
import { formatPath } from "./path-lexical-runtime.js";

export function emitParsePath(value) {
  const fromPath = (code) => `std::rc::Rc::<str>::from(${code}.to_string_lossy().into_owned())`;
  return `{
    let value = ${value};
    let path = std::path::Path::new(&*value);
    let root: std::path::PathBuf = path.components().take_while(|part|
      matches!(part, std::path::Component::Prefix(_) | std::path::Component::RootDir)
    ).collect();
    let dir = if path.file_name().is_some() { path.parent().unwrap_or(path) } else { path };
    let ext = path.extension().map(|ext| format!(".{}", ext.to_string_lossy())).unwrap_or_default();
    ${emitAggregate([
      fromPath("root"), fromPath("dir"), fromPath("path.file_name().unwrap_or_default()"),
      "std::rc::Rc::<str>::from(ext)", fromPath("path.file_stem().unwrap_or_default()"),
    ])}
  }`;
}

export function emitFormatPath(value) {
  return `{
    ${formatPath}
    let (root, dir, base, ext, name) = ${value};
    let path = jayess_format_path(&root, &dir, &base, &ext, &name);
    std::rc::Rc::<str>::from(path.to_string_lossy().into_owned())
  }`;
}
