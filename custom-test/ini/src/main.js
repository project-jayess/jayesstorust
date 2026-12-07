import { getSection, getValue, parse, stringify } from "jayess:ini";
import { get, has } from "jayess:object";
import { print } from "jayess:console";

function main() {
  const data = parse("# comment\r\n title = café \r\n[server]\r\n url = a=b\r\n; comment\n[server]\nport=42\n[empty]\n");
  if (get(data, "title") !== "café" || !has(data, "server") || has(data, "missing")) { return 1; }
  const server = getSection(data, "server");
  if (server === null || get(server, "port") !== "42" || getValue(data, "server") !== null) { return 1; }
  const expected = "title=café\n[empty]\n[server]\nport=42\nurl=a=b\n";
  if (stringify(data) !== expected || stringify(parse(expected)) !== expected) { return 2; }
  const fixed = { "": { title: "café" }, empty: {}, server: { url: "a=b", port: "42" } };
  if (stringify(fixed) !== expected || stringify({}) !== "") { return 3; }
  try { parse("[broken"); return 4; } catch (message) {}
  try { parse("server=old\n[server]"); return 5; } catch (message) {}
  try { stringify({ key: "line\nbreak" }); return 6; } catch (message) {}
  print(42);
  return 42;
}
