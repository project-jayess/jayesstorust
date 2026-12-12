export function runtime_path() {
  return `
use std::path::{Component, Path, PathBuf};

fn path_value(path: &Path) -> V {
    V::text(path.to_str().unwrap_or_else(|| fault("Expected a UTF-8 path")))
}

fn normalize(path: &Path) -> PathBuf {
    let mut result = PathBuf::new();
    for component in path.components() {
        match component {
            Component::CurDir => {}
            Component::ParentDir => {
                if matches!(result.components().next_back(), Some(Component::Normal(_))) {
                    result.pop();
                } else if !result.has_root() {
                    result.push("..");
                }
            }
            other => result.push(other.as_os_str()),
        }
    }
    if result.as_os_str().is_empty() { result.push("."); }
    result
}

fn combined(args: &[V]) -> PathBuf {
    let mut result = PathBuf::new();
    for part in args { result.push(text(part)); }
    result
}

pub fn path_join(args: Vec<V>) -> V {
    path_value(&normalize(&combined(&args)))
}

pub fn path_resolve(args: Vec<V>) -> V {
    let path = combined(&args);
    let path = if path.as_os_str().is_empty() { Path::new(".") } else { &path };
    path_value(&normalize(&io_result(std::path::absolute(path), "resolve")))
}

pub fn path_dirname(args: Vec<V>) -> V {
    let input = arg(&args, 0);
    let path = Path::new(text(&input));
    match path.parent() {
        Some(parent) if !parent.as_os_str().is_empty() => path_value(parent),
        None if path.has_root() => path_value(path),
        _ => V::text("."),
    }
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
`;
}
