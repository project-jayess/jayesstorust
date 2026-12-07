import * as xml from "jayess:xml";
import * as json from "jayess:json";
import { print } from "jayess:console";

function main() {
  const source = "<note z=\"&quot;\" a=\"x&#10;y\">before &amp; <child/> after</note>";
  const expected = "<note a=\"x&#10;y\" z=\"&quot;\">before &amp; <child/> after</note>";
  const tree = xml.parse(source);
  if (xml.stringify(tree) !== expected) { return 1; }
  const children = json.get(tree, "children");
  if (children === null) { return 2; }
  const child = json.at(children, 1);
  if (child === null) { return 3; }
  if (xml.stringify(child) !== "<child/>") { return 4; }
  if (xml.stringify({ name: "p", children: [{ text: "<&>" }] }) !== "<p>&lt;&amp;&gt;</p>") { return 5; }
  try { xml.parse("<a></b>"); return 6; } catch (message) {}
  try { xml.parse("<!DOCTYPE x [<!ENTITY local 'text'>]><x>&local;</x>"); return 7; } catch (message) {}
  try { xml.stringify({ name: "bad name" }); return 8; } catch (message) {}
  print(42);
  return 42;
}
