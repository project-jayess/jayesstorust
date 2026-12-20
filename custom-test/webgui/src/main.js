import { loadDir } from "jayess:webgui";

function main() {
  const window = loadDir("./site", {
    title: "Jayess WebGUI",
    width: 640,
    height: 400,
  });
  var requests = 0;
  window.onRequest((job, payload) => {
    if (job !== "greet") { return "Unknown job."; }
    requests = requests + 1;
    window.run(`document.querySelector("#activity").textContent = "Native requests handled: ${requests}";`);
    return `Hello, ${payload}!`;
  });
  window.run(`document.querySelector("#activity").textContent = "The native app is ready.";`);
  return 0;
}
