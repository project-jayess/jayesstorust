import * as mime from "jayess:mime";
import { print } from "jayess:console";

function main() {
  if (mime.lookup("assets/logo.SVG") !== "image/svg+xml" || mime.lookup("assets\\logo.JPEG") !== "image/jpeg") { return 1; }
  if (mime.lookup(".MJS") !== "text/javascript" || mime.lookup("wasm") !== "application/wasm") { return 2; }
  if (mime.lookup("file.unknown") !== "application/octet-stream") { return 3; }
  if (mime.extension(" IMAGE/JPEG ; charset=UTF-8") !== ".jpg" || mime.extension("application/javascript") !== ".js") { return 4; }
  if (mime.extension("application/octet-stream") !== "") { return 5; }
  if (!mime.isText("APPLICATION/PROBLEM+JSON") || !mime.isText("image/svg+xml") || mime.isText("image/png")) { return 6; }
  if (mime.charset("text/plain; note=\"a; charset=decoy\"; Charset = \"UTF-8\"") !== "utf-8") { return 7; }
  if (mime.charset("text/plain") !== "") { return 8; }
  print(42);
  return 42;
}
