import { mimeRuntime } from "./mime-runtime.js";

const functions = {
  "mime.lookup": "mime_lookup_path",
  "mime.extension": "mime_extension_for",
  "mime.isText": "mime_is_text",
  "mime.charset": "mime_charset_parameter",
};

export function emitMime(operation, input) {
  const target = functions[operation];
  if (!target) throw new TypeError(`Unsupported MIME intrinsic: ${operation}`);
  const value = `${target}(&input)`;
  return `{
    ${mimeRuntime}
    let input = ${input};
    ${operation === "mime.isText" ? value : `std::rc::Rc::<str>::from(${value})`}
  }`;
}
