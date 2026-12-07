import * as markdown from "jayess:markdown";
import { print } from "jayess:console";

function main() {
  const source = "# Title\n\n<a> & text\n\n- [Docs](https://example.com)\n- Next\n\n```js\n<a>\nline\n```";
  const expected = "<h1>Title</h1><p>&lt;a&gt; &amp; text</p><ul><li><a href=\"https://example.com\">Docs</a></li><li>Next</li></ul><pre><code>&lt;a&gt;\nline</code></pre>";
  if (markdown.toHtml(source) !== expected) { return 1; }
  if (markdown.toSafeHtml("[bad](javascript:alert)") === "<p><a href=\"javascript:alert\">bad</a></p>") { return 2; }
  var count = 0;
  for (const token of markdown.tokenize(source)) {
    if (count === 0 && (token.type !== "heading" || token.level !== 1)) { return 3; }
    if (token.type === "code" && (token.language !== "js" || token.text !== "<a>\nline")) { return 4; }
    count = count + 1;
  }
  if (count !== 5) { return 5; }
  try { markdown.tokenize("```\nno close"); return 6; } catch (message) {}
  print(42);
  return 42;
}
