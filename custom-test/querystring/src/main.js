import * as query from "jayess:querystring";
import * as object from "jayess:object";
import { print } from "jayess:console";

function main() {
  const values = query.parse("?z=old&&z=%C3%A9+%20%25&flag&a=x=y");
  if (query.get(values, "z") !== "é  %" || query.get(values, "flag") !== "") { return 1; }
  if (query.has(values, "missing") || query.get(values, "missing") !== null) { return 2; }
  const alias = query.set(values, "key&", "+#");
  object.set(alias, "z", "é %");
  const encoded = "a=x%3Dy&flag=&key%26=%2B%23&z=%C3%A9+%25";
  if (query.stringify(values) !== encoded) { return 3; }
  if (query.stringify(query.parse(encoded)) !== encoded) { return 4; }
  if (query.stringify({ z: "last", a: "first" }) !== "a=first&z=last") { return 5; }
  if (query.stringify({}) !== "" || query.stringify(query.parse("?&&")) !== "") { return 6; }
  try { query.parse("bad=%ZZ"); return 7; } catch (message) {}
  try { query.parse("bad=%FF"); return 8; } catch (message) {}
  print(42);
  return 42;
}
