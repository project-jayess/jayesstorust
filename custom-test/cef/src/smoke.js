import { statSync, writeNewTextSync } from "jayess:fs";
import { requestClose } from "jayess:window";

export function verifyBrowser(window, ready, stop) {
  const state = { received: false, frames: 0 };
  window.onRequest((job, text) => {
    if (job === "greet") { return `Hello, ${text}!`; }
    if (job === "verify" && text === "Hello, CEF!" && !state.received) {
      writeNewTextSync(ready, text);
      state.received = true;
    }
    return text;
  });
  window.run(`(async () => {
    const answer = await window.jayess.request("greet", "CEF");
    await window.jayess.request("verify", answer);
  })();`);
  const attached = window.attachRenderer(1, (host, frame) => {
    if (state.frames % 30 === 0 && statSync(stop).exists) { requestClose(host); }
    state.frames = state.frames + 1;
    return false;
  });
  return attached ? 0 : 1;
}
