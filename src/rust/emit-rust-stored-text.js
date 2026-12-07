export function emitRustTextBuffer({ buffer, optional }, value, prepare) {
  const convert = (text) => prepare(buffer, `(*${text})`, []);
  return optional ? `${value}.as_ref().map(|text| ${convert("text")})` : convert(value);
}

export function emitRustTextReference({ optional, method }, value) {
  if (!optional) return method ? `${value}.${method}()` : value;
  const reference = `${value}.as_ref()`;
  return method ? `${reference}.map(|text| text.${method}())` : reference;
}
