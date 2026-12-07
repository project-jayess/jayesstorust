import { escapeAttribute, escapeText, fragment, tag } from "jayess:html";
import { mutable } from "jayess:object";
import { print } from "jayess:console";

function main() {
  if (escapeText("é<&>\"'") !== "é&lt;&amp;&gt;\"'") { return 1; }
  if (escapeAttribute("é<&>\"'") !== "é&lt;&amp;&gt;&quot;&#39;") { return 2; }
  const heading = tag("h1", { title: "\"<&'", "class": "headline" }, [escapeText("é < 42")]);
  if (heading !== "<h1 class=\"headline\" title=\"&quot;&lt;&amp;&#39;\">é &lt; 42</h1>") { return 3; }
  const paragraph = tag("p", mutable({ id: "intro" }), ["<em>Rendered</em>"]);
  if (fragment([heading, paragraph]) !== "<h1 class=\"headline\" title=\"&quot;&lt;&amp;&#39;\">é &lt; 42</h1><p id=\"intro\"><em>Rendered</em></p>") { return 4; }
  if (tag("span", {}, []) !== "<span></span>" || fragment([]) !== "") { return 5; }
  try { tag("bad name", {}, []); return 6; } catch (message) {}
  try { tag("p", { "bad name": "value" }, []); return 7; } catch (message) {}
  print(42);
  return 42;
}
