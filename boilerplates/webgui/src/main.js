import { loadDir } from "jayess:webgui";

function main() {
  const window = loadDir("./site", { title: "Jayess WebGUI", width: 640, height: 420 });
  window.onRequest((job, name) => {
    if (job === "greet") { return `Hello, ${name}!`; }
    return "Unknown request.";
  });
  return 0;
}
