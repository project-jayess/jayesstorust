import { parse, serialize } from "jayess:cookie";
import { get, has } from "jayess:object";
import { print } from "jayess:console";

function main() {
  const cookies = parse(" id = 1 ; invalid ; id=42 ; token=a=b ; empty= ; bad name=ignored");
  if (get(cookies, "id") !== "42" || get(cookies, "token") !== "a=b" || get(cookies, "empty") !== "") { return 1; }
  if (has(cookies, "bad name") || has(parse(null), "id") || has(parse(""), "id")) { return 2; }
  const header = serialize("id", "42", {
    secure: true, sameSite: "lax", path: "/", domain: "example.org", maxAge: 60, httpOnly: true,
    expires: "Thu, 01 Jan 1970 00:00:00 GMT"
  });
  if (header !== "id=42; Path=/; Domain=example.org; Max-Age=60; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax") { return 3; }
  if (serialize("token", "", { maxAge: -1, secure: false }) !== "token=; Max-Age=-1") { return 4; }
  try { serialize("bad name", "value", {}); return 5; } catch (message) {}
  try { serialize("id", "bad;value", {}); return 6; } catch (message) {}
  try { serialize("id", "value", { path: "/\r\nX-Test: yes" }); return 7; } catch (message) {}
  try { serialize("id", "value", { sameSite: "other" }); return 8; } catch (message) {}
  print(42);
  return 42;
}
