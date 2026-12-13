export const normalizePath = `
fn jayess_normalize_path(path: &std::path::Path) -> std::path::PathBuf {
    use std::path::{Component, PathBuf};
    let mut result = PathBuf::new();
    for component in path.components() {
        match component {
            Component::CurDir => {}
            Component::ParentDir => match result.components().next_back() {
                Some(Component::Normal(_)) => { result.pop(); }
                _ if !result.has_root() => result.push(".."),
                _ => {}
            },
            part => result.push(part.as_os_str()),
        }
    }
    if result.as_os_str().is_empty() { result.push("."); }
    result
}
`;

export const relativePath = `
fn jayess_relative_path(from: &std::path::Path, to: &std::path::Path) -> std::path::PathBuf {
    if from.components().next() != to.components().next() { return to.to_path_buf(); }
    let common = from.components().zip(to.components()).take_while(|(left, right)| left == right).count();
    let mut result = std::path::PathBuf::new();
    for _ in from.components().skip(common) { result.push(".."); }
    result.extend(to.components().skip(common));
    result
}
`;

export const formatPath = `
fn jayess_format_path(root: &str, dir: &str, base: &str, ext: &str, name: &str) -> std::path::PathBuf {
    let mut path = std::path::PathBuf::from(if dir.is_empty() { root } else { dir });
    if !base.is_empty() {
        path.push(base);
    } else if !name.is_empty() || !ext.is_empty() {
        let dot = if ext.is_empty() || ext.starts_with('.') { "" } else { "." };
        path.push(format!("{}{}{}", name, dot, ext));
    }
    path
}
`;
