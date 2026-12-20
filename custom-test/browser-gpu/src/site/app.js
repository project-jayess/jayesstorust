const status = document.querySelector("#status");
const pause = document.querySelector("#pause");

async function send(job, payload = "") {
  try {
    const state = await window.jayess.request(job, payload);
    status.textContent = state;
    pause.textContent = state === "Paused" ? "Resume" : "Pause";
  } catch (error) {
    status.textContent = error.message;
  }
}

function ready() {
  if (Math.abs(window.innerWidth - 260) <= 2) send("ready", "panel ready");
}

pause.addEventListener("click", () => send("pause"));
document.querySelector("#palette").addEventListener("click", () => send("palette"));
window.addEventListener("resize", ready);
ready();
