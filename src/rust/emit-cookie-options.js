import { cookieOptions } from "../stdlib/cookie.js";
import { readField } from "./emit-object.js";

const rustNames = { maxAge: "max_age", httpOnly: "http_only", sameSite: "same_site" };

export function emitCookieOptions(type) {
  const fields = [...cookieOptions].flatMap(([name, fieldType]) => {
    const index = type.fields.findIndex(([key]) => key === name);
    if (index === -1) return [];
    const read = readField("options", { index, type: fieldType });
    const value = fieldType === "boolean" ? read : `Some(${read})`;
    return [`${rustNames[name] ?? name}: ${value},`];
  });
  return `CookieOptions { ${fields.join(" ")} ..Default::default() }`;
}
