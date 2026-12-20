import { resolved, waitSync } from "jayess:async";
import { print } from "jayess:console";
import * as xml from "jayess:xml";

function Panel({ width, children }) {
  return <group width={width}>{children}</group>;
}

async function scene() {
  const label = await resolved("<é>&");
  const width = 20;
  return <scene height="40"><Panel width={width < 30 ? 42 : 0}>
    <text label={"a\nb\tc"}>{label}</text>
    {[<rectangle id="first"/>, null, <rectangle id="second"/>]}
  </Panel></scene>;
}

function main() {
  const markup = waitSync(scene());
  const expected = "<scene height=\"40\"><group width=\"42\">\n    <text label=\"a&#10;b&#9;c\">&lt;é&gt;&amp;</text>\n    <rectangle id=\"first\"/><rectangle id=\"second\"/>\n  </group></scene>";
  if (!xml.isMarkup(markup) || xml.stringify(xml.parse(markup)) !== expected) { return 1; }
  print(42);
  return 42;
}
