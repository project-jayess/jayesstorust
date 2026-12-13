import { nextFrame, status } from "jayess:media";
import { floor } from "jayess:math";
import { length, mutable, pop, push, snapshot } from "jayess:array";
import { patchScene, requestSceneFrame, setSceneImage } from "jayess:canvas";
import { progress } from "./media-timeline.js";

function time(seconds) {
  const total = floor(seconds);
  const minutes = floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder < 10 ? "0" : ""}${remainder}`;
}

export function playerView(state, width) {
  const position = floor(width * progress(state));
  const caption = state.error !== "" ? state.error : !state.open ? "Closed" : !state.ready ? "Loading…"
    : `${time(state.position)} / ${time(state.duration)}${state.ended ? " · Ended" : ""}`;
  return { position, caption, play: state.playing ? "Pause" : "Play", mute: state.muted ? "Unmute" : "Mute",
    loop: state.looping ? "Loop on" : "Loop off" };
}

function changed(edits, id, name, previous, value) {
  if (previous !== value) { push(edits, { id, name, value }); }
}

export function refreshPlayer(surface, id, player, frameSource, width, current) {
  if (frameSource !== "") {
    const frame = nextFrame(player);
    if (frame !== null) { setSceneImage(surface, frameSource, frame); }
  }
  const state = status(player);
  const view = playerView(state, width);
  const edits = mutable([{ id: "", name: "", value: "" }]);
  pop(edits);
  changed(edits, `${id}--time`, "text", current.caption, view.caption);
  changed(edits, `${id}--seek--progress`, "w", `${current.position}`, `${view.position}`);
  changed(edits, `${id}--play`, "text", current.play, view.play);
  changed(edits, `${id}--mute`, "text", current.mute, view.mute);
  changed(edits, `${id}--loop`, "text", current.loop, view.loop);
  if (length(edits) > 0) {
    patchScene(surface, snapshot(edits));
    current.caption = view.caption;
    current.position = view.position;
    current.play = view.play;
    current.mute = view.mute;
    current.loop = view.loop;
  }
  if (state.open && state.error === "") {
    requestSceneFrame(surface, `${id}--time`, frameSource !== "" && state.playing ? 16 : 80);
  }
}
