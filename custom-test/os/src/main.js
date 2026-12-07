import * as os from "jayess:os";
import { getEnv } from "jayess:process";
import { print } from "jayess:console";

function main() {
  const platform = os.platform();
  const windows = platform === "windows";
  if (windows && os.newline() !== "\r\n") { return 1; }
  if (!windows && os.newline() !== "\n") { return 2; }
  if (os.tmpDir() === "") { return 3; }
  const mode = getEnv("JAYESS_OS_PROBE");
  if (mode === "configured" && (os.homeDir() !== "jayess-home" || os.hostname() !== "jayess-host")) {
    return 4;
  }
  if (mode === "missing" && (os.homeDir() !== null || os.hostname() !== null)) {
    return 5;
  }
  print(platform);
  print(os.arch());
  print(42);
  return 42;
}
