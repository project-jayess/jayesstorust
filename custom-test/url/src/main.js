import * as url from "jayess:url";
import { print } from "jayess:console";

function main() {
  const text = "https://[::1]:8080/a/page?q=first&q=second#part";
  const parts = url.parse(text);
  if (parts.scheme !== "https" || parts.host !== "[::1]:8080" || parts.path !== "/a/page") { return 1; }
  if (parts.query !== "q=first&q=second" || parts.fragment !== "part" || url.format(parts) !== text) { return 2; }
  if (url.format({ host: "example.com", scheme: "https", path: null }) !== "https://example.com/") { return 3; }
  if (url.format({}) !== "" || url.format(url.parse("mailto:a@example.com")) !== "mailto:a@example.com") { return 4; }
  if (url.joinPath(text, "next") !== "https://[::1]:8080/a/next?q=first&q=second#part") { return 5; }
  if (url.joinPath(text, "/next") !== "https://[::1]:8080/next?q=first&q=second#part") { return 6; }
  if (url.getQuery(text, "q") !== "first" || url.getQuery(text, "missing") !== null) { return 7; }
  if (url.getQuery("/?x=a%20b&flag", "x") !== "a%20b" || url.getQuery("/?flag", "flag") !== "") { return 8; }
  if (url.setQuery(text, "q", "new") !== "https://[::1]:8080/a/page?q=new&q=second#part") { return 9; }
  if (url.setQuery("/a#part", "flag", "") !== "/a?flag=#part") { return 10; }
  print(42);
  return 42;
}
