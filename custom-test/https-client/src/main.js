import { request, text } from "jayess:http";
import { waitSync } from "jayess:async";
import { argv } from "jayess:process";
import { readTextSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  var index = 0;
  var url = "";
  var filename = "";
  var wrongHost = "";
  for (const arg of argv()) {
    if (index === 1) { url = arg; }
    if (index === 2) { filename = arg; }
    if (index === 3) { wrongHost = arg; }
    index = index + 1;
  }
  if (index !== 4) { print("Pass the HTTPS URL, CA certificate path, and mismatched-host URL."); return 1; }
  const tls = { trustAnchors: [readTextSync(filename)] };
  const response = waitSync(request({ url: url, tls: tls, timeoutMillis: 3000 }));
  if (response.statusCode !== 200 || text(response) !== "42") { return 2; }
  try { waitSync(request({ url: url, timeoutMillis: 3000 })); return 3; } catch (message) {}
  try { waitSync(request({ url: wrongHost, tls: tls, timeoutMillis: 3000 })); return 4; } catch (message) {}
  print(42);
  return 42;
}
