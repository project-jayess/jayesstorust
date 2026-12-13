import { join } from "jayess:array";
import { formatPath, normalizePath, relativePath } from "../rust/path-lexical-runtime.js";

export function runtime_path() {
  return join([normalizePath, relativePath, formatPath, `
use std::path::{Component, Path, PathBuf};

fn path_value(path: &Path) -> V {
    V::text(path.to_str().unwrap_or_else(|| fault("Expected a UTF-8 path")))
}

fn absolute(path: &Path) -> PathBuf {
    let path = if path.as_os_str().is_empty() { Path::new(".") } else { path };
    jayess_normalize_path(&io_result(std::path::absolute(path), "resolve"))
}

fn combined(args: &[V]) -> PathBuf {
    let mut result = PathBuf::new();
    for part in args { result.push(text(part)); }
    result
}

pub fn path_join(args: Vec<V>) -> V {
    path_value(&jayess_normalize_path(&combined(&args)))
}

pub fn path_resolve(args: Vec<V>) -> V {
    path_value(&absolute(&combined(&args)))
}

pub fn path_relative(args: Vec<V>) -> V {
    let from = absolute(Path::new(text(&args[0])));
    let to = absolute(Path::new(text(&args[1])));
    path_value(&jayess_relative_path(&from, &to))
}

pub fn path_normalize(args: Vec<V>) -> V {
    path_value(&jayess_normalize_path(Path::new(text(&args[0]))))
}

pub fn path_dirname(args: Vec<V>) -> V {
    let input = arg(&args, 0);
    let path = Path::new(text(&input));
    let parent = path.parent().filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or_else(|| if path.has_root() { path } else { Path::new(".") });
    path_value(parent)
}

pub fn path_basename(args: Vec<V>) -> V {
    let name = Path::new(text(&args[0])).file_name().unwrap_or_default();
    path_value(Path::new(name))
}

pub fn path_isAbsolute(args: Vec<V>) -> V {
    V::Bool(Path::new(text(&arg(&args, 0))).is_absolute())
}

pub fn path_extname(args: Vec<V>) -> V {
    let input = arg(&args, 0);
    Path::new(text(&input)).extension().map(|ext| {
        V::text(format!(".{}", ext.to_str().unwrap_or_else(|| fault("Expected a UTF-8 extension"))))
    }).unwrap_or_else(|| V::text(""))
}

pub fn path_parse(args: Vec<V>) -> V {
    let input = arg(&args, 0);
    let path = Path::new(text(&input));
    let root: PathBuf = path.components()
        .take_while(|part| matches!(part, Component::Prefix(_) | Component::RootDir))
        .collect();
    let dir = if path.file_name().is_some() { path.parent().unwrap_or(path) } else { path };
    let part = |value: Option<&std::ffi::OsStr>| path_value(Path::new(value.unwrap_or_default()));
    let extension = path.extension().map(|ext| format!(".{}", ext.to_string_lossy())).unwrap_or_default();
    V::record(vec![
        ("root", path_value(&root)), ("dir", path_value(dir)), ("base", part(path.file_name())),
        ("ext", V::text(extension)), ("name", part(path.file_stem())),
    ])
}
pub fn path_format(args: Vec<V>) -> V {
    let V::Record(parts) = &args[0] else { fault("path.format: expected a path record"); };
    let parts = parts.borrow();
    let field = |name| parts.get(name).map_or("", text);
    path_value(&jayess_format_path(field("root"), field("dir"), field("base"), field("ext"), field("name")))
}

pub fn path_separator(_args: Vec<V>) -> V { V::text(std::path::MAIN_SEPARATOR_STR) }
pub fn path_delimiter(_args: Vec<V>) -> V { V::text(if cfg!(windows) { ";" } else { ":" }) }

`], "");
}
