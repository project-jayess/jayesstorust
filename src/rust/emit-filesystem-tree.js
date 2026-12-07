const pathCheck = `
fn tree_path(text: &str) -> std::io::Result<std::path::PathBuf> {
    use std::path::{Component, Path};
    let path = Path::new(text);
    if text.is_empty() || path.components().any(|part| part == Component::ParentDir) {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput,
            "expected a nonempty path without parent-directory components"));
    }
    Ok(path.components().collect())
}`;

const copyTree = `
let source = tree_path(&source)?;
let destination = tree_path(&destination)?;
if !std::fs::symlink_metadata(&source)?.is_dir() {
    return Err(invalid("expected a directory source"));
}
let source = source.canonicalize()?;
let name = destination.file_name().ok_or_else(|| invalid("expected a new destination directory"))?;
let parent = destination.parent().filter(|path| !path.as_os_str().is_empty())
    .unwrap_or_else(|| std::path::Path::new(".")).canonicalize()?;
if parent.starts_with(&source) {
    return Err(invalid("destination is inside the source tree"));
}
let destination = parent.join(name);
std::fs::create_dir(&destination)?;
let mut pending = vec![(source, destination)];
while let Some((directory, target)) = pending.pop() {
    for entry in std::fs::read_dir(directory)? {
        let entry = entry?;
        let kind = entry.file_type()?;
        let output = target.join(entry.file_name());
        if kind.is_dir() {
            std::fs::create_dir(&output)?;
            pending.push((entry.path(), output));
        } else if kind.is_file() {
            std::fs::copy(entry.path(), output)?;
        } else {
            return Err(invalid("source contains a symbolic link or special file"));
        }
    }
}
Ok(())
`;

const removeTree = `
let source = tree_path(&source)?;
let kind = match std::fs::symlink_metadata(&source) {
    Ok(metadata) => metadata.file_type(),
    Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(0.0),
    Err(error) => return Err(error),
};
if kind.is_file() {
    std::fs::remove_file(&source)?;
    return Ok(1.0);
}
if !kind.is_dir() {
    return Err(invalid("expected a regular file or directory root"));
}
let source = source.canonicalize()?;
if source.parent().is_none() || std::env::current_dir()?.canonicalize()?.starts_with(&source) {
    return Err(invalid("cannot remove a filesystem root or the working directory tree"));
}
let mut count = 1_u64;
let mut pending = vec![source.clone()];
while let Some(directory) = pending.pop() {
    for entry in std::fs::read_dir(directory)? {
        let entry = entry?;
        count += 1;
        if entry.file_type()?.is_dir() {
            pending.push(entry.path());
        }
    }
}
std::fs::remove_dir_all(source)?;
Ok(count as f64)
`;

export function emitFilesystemTree(operation, args, complete) {
  const copy = operation === "fs.copyRecursiveSync";
  const [source, destination, options] = args;
  const option = copy ? options : destination;
  const result = copy ? "()" : "f64";
  return `{
    let source = ${source};
    ${copy ? `let destination = ${destination};` : ""}
    ${option === undefined ? "" : `let _ = ${option};`}
    ${pathCheck}
    let invalid = |message| std::io::Error::new(std::io::ErrorKind::InvalidInput, message);
    ${complete(`(|| -> std::io::Result<${result}> { ${copy ? copyTree : removeTree} })()`)}
  }`;
}
