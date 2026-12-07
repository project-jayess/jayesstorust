import { sanitizeSubset } from "jayess:html";
import { print } from "jayess:console";

function main() {
  if (sanitizeSubset("<h2>é & title</h2><p><code>x</code></p>") !== "<h2>é &amp; title</h2><p><code>x</code></p>") { return 1; }
  if (sanitizeSubset("<a href=\"https://example.org/?x=1&y=2\">go</a>") !== "<a href=\"https://example.org/?x=1&amp;y=2\">go</a>") { return 2; }
  if (sanitizeSubset("<a href=\"/docs\">go</a>") !== "<a href=\"/docs\">go</a>") { return 3; }
  if (sanitizeSubset("<script>x</script><p title=\"x\">") !== "&lt;script&gt;x&lt;/script&gt;&lt;p title=\"x\"&gt;") { return 4; }
  if (sanitizeSubset("<a href=\"javascript:example\">") !== "&lt;a href=\"javascript:example\"&gt;") { return 5; }
  if (sanitizeSubset("<a href=\"//example.org\">") !== "&lt;a href=\"//example.org\"&gt;") { return 6; }
  if (sanitizeSubset("<a href=\"/docs\" title=\"x\">") !== "&lt;a href=\"/docs\" title=\"x\"&gt;") { return 7; }
  if (sanitizeSubset("<a href=\"&#47;&#47;example.org\">") !== "&lt;a href=\"&amp;#47;&amp;#47;example.org\"&gt;") { return 8; }
  if (sanitizeSubset("left <unfinished") !== "left &lt;unfinished") { return 9; }
  print(42);
  return 42;
}
