import { cookieOptions } from "../stdlib/cookie.js";
import { emitThrow } from "./emit-exceptions.js";
import { readField } from "./emit-object.js";

const names = {
  path: "Path", domain: "Domain", maxAge: "Max-Age", expires: "Expires",
  httpOnly: "HttpOnly", secure: "Secure", sameSite: "SameSite",
};

export function emitCookieOptions(type) {
  return [...cookieOptions].map(([name, fieldType]) => {
    const index = type.fields.findIndex(([key]) => key === name);
    if (index === -1) return "";
    const read = readField("options", { index, type: fieldType });
    return `{ let option = ${read}; ${appendOption(name, fieldType)} }`;
  }).join(" ");
}

function appendOption(name, type) {
  const label = names[name];
  if (type === "boolean") return `if option { output.push_str("; ${label}"); }`;
  const append = (value) => `output.push_str("; ${label}="); output.push_str(${value});`;
  const invalid = emitThrow(`"cookie.serialize: invalid ${name} option"`);
  if (name === "maxAge") {
    return `if option.fract() != 0.0 || option.abs() > 9_007_199_254_740_991.0 { ${invalid} }
      ${append("&(option as i64).to_string()")}`;
  }
  if (name === "sameSite") {
    return `let value = match option.to_ascii_lowercase().as_str() {
      "strict" => "Strict", "lax" => "Lax", "none" => "None", _ => { ${invalid} },
    };
    ${append("value")}`;
  }
  const valid = name === "domain"
    ? "!option.is_empty() && option.bytes().all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'-'))"
    : "!option.is_empty() && valid_field(&option)";
  return `if !(${valid}) { ${invalid} } ${append("&option")}`;
}
