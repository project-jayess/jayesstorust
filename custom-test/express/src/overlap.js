import { sleep } from "jayess:timers";

export function addOverlapRoutes(api) {
  const state = { waiting: false, released: false };
  api.get("/slow", async (req, res) => {
    state.waiting = true;
    state.released = false;
    var attempts = 150;
    while (!state.released && attempts > 0) {
      await sleep(20);
      attempts = attempts - 1;
    }
    state.waiting = false;
    res.json({ released: state.released });
  });
  api.get("/release", (req, res) => {
    if (state.waiting) { state.released = true; }
    res.json({ waiting: state.waiting });
  });
}
