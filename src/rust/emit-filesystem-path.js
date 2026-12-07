export function emitFilesystemPath(method, filename, description, complete) {
  const path = complete(`std::fs::${method}(${filename})`);
  const text = complete(`${path}.into_os_string().into_string().map_err(|_| "${description} is not UTF-8")`);
  return `std::rc::Rc::<str>::from(${text})`;
}
