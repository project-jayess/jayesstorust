export function emitFilesystemAppend(path, value, binary, complete) {
  const bytes = binary ? "data.borrow().as_slice()" : "data.as_bytes()";
  const append = `std::fs::OpenOptions::new().create(true).append(true).open(&*path)
    .and_then(|mut file| std::io::Write::write_all(&mut file, ${bytes}))`;
  return `{
    let path = ${path};
    let data = ${value};
    ${complete(append)}
  }`;
}
