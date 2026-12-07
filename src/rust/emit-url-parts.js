import { urlFields } from "../stdlib/url.js";
import { isNullableType } from "../semantic/value-types.js";
import { readField } from "./emit-object.js";

export const parseUrlParts = `fn parse_url(text: &str) -> (&str, &str, &str, &str, &str) {
  let (text, fragment) = text.split_once('#').unwrap_or((text, ""));
  let (text, query) = text.split_once('?').unwrap_or((text, ""));
  let (scheme, rest) = text.split_once(':').filter(|(scheme, _)| {
    let mut bytes = scheme.bytes();
    bytes.next().is_some_and(|byte| byte.is_ascii_alphabetic()) &&
      bytes.all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'+' | b'-' | b'.'))
  }).unwrap_or(("", text));
  let (host, path) = if let Some(authority) = rest.strip_prefix("//") {
    let boundary = authority.find('/').unwrap_or(authority.len());
    authority.split_at(boundary)
  } else { ("", rest) };
  (scheme, host, path, query, fragment)
}`;

export const formatUrlParts = `|scheme: &str, host: &str, path: &str, query: &str, fragment: &str| {
  let mut text = String::new();
  if !scheme.is_empty() { text.push_str(scheme); text.push(':'); }
  if !host.is_empty() {
    text.push_str("//");
    text.push_str(host);
    if !path.starts_with('/') { text.push('/'); }
  }
  text.push_str(path);
  if !query.is_empty() { text.push('?'); text.push_str(query); }
  if !fragment.is_empty() { text.push('#'); text.push_str(fragment); }
  std::rc::Rc::<str>::from(text)
}`;

export function emitUrlFields(type) {
  return urlFields.map((field) => {
    const index = type.fields.findIndex(([name]) => name === field);
    const slotType = type.fields[index]?.[1];
    if (slotType === undefined || slotType === "null") return '""';
    const fieldValue = readField("parts", { index, type: slotType, slotType, sparse: type.sparse });
    return type.sparse || isNullableType(slotType) ? `${fieldValue}.as_deref().unwrap_or("")` : `&${fieldValue}`;
  }).join(", ");
}
