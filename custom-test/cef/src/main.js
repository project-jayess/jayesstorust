import { loadDir } from "jayess:cef";
import { getEnv } from "jayess:process";
import { verifyBrowser } from "./smoke.js";

function main() {
  const window = loadDir("./site", { title: "Jayess CEF", width: 600, height: 360 });
  const ready = getEnv("JAYESS_CEF_PROBE_READY") ?? "";
  const stop = getEnv("JAYESS_CEF_PROBE_STOP") ?? "";
  if (ready !== "" && stop !== "") { return verifyBrowser(window, ready, stop); }
  window.onRequest((job, name) => {
    if (job !== "greet") { return "Unknown request."; }
    window.run(`document.querySelector("#activity").textContent = "Native Jayess handled the request.";`);
    return `Hello, ${name}!`;
  });
  window.run(`document.querySelector("#activity").textContent = "Chromium is ready.";`);
  return 0;
}
