import * as canvas from "jayess:canvas";
import * as media from "jayess:media";
import * as window from "jayess:window";
import { getPixel } from "jayess:image";
import { floor, abs } from "jayess:math";
import { millis } from "jayess:time";
import { join } from "jayess:path";
import { print } from "jayess:console";
import { updatePage } from "./app-state.js";
import { attribute, click, key } from "./smoke-input.js";

function waitFor(host, condition, failure) {
  const deadline = millis() + 6000;
  while (millis() < deadline && !window.shouldClose(host)) {
    window.waitEvent(host, 24);
    if (condition()) { return; }
  }
  throw failure;
}

function sampleFrame(surface) {
  const bounds = canvas.elementBounds(surface, "qa-video--frame");
  if (bounds === null) { throw "Expected a Skia video frame"; }
  const first = getPixel(surface, floor(bounds.x + bounds.width * 0.35), floor(bounds.y + bounds.height * 0.35));
  const second = getPixel(surface, floor(bounds.x + bounds.width * 0.65), floor(bounds.y + bounds.height * 0.65));
  if (first === null || second === null) { throw "Video frame pixel readback failed"; }
  return `${first.red},${first.green},${first.blue};${second.red},${second.green},${second.blue}`;
}

function checkVideo({ host, surface }, video, shots) {
  const initial = sampleFrame(surface);
  click(surface, "qa-video--play");
  waitFor(host, () => media.status(video).position > 0.25 && sampleFrame(surface) !== initial, "Skia video did not show changing frames");
  if (canvas.focusedElement(surface) !== "qa-video--play" || attribute(surface, "qa-video--play", "text") !== "Pause") {
    throw "A frame update lost player focus or its transport label";
  }
  if (shots !== "" && !canvas.savePng(surface, join(shots, "media-playing.png"))) { throw "Could not save the native video frame"; }
  click(surface, "qa-video--play");
  waitFor(host, () => !media.status(video).playing, "Video did not pause");
  click(surface, "qa-video--mute");
  if (media.status(video).muted) { throw "Video mute control did not unmute"; }
  click(surface, "qa-video--mute");
  click(surface, "qa-video--seek");
  waitFor(host, () => abs(media.status(video).position - media.status(video).duration / 2) < 0.25, "Video did not seek to the timeline position");
  key(surface, "left");
  waitFor(host, () => media.status(video).position < 0.2, "Video arrow-key seek failed");
  click(surface, "qa-video--seek");
  waitFor(host, () => media.status(video).position > 1, "Video second timeline seek failed");
  key(surface, "home");
  waitFor(host, () => media.status(video).position < 0.2, "Video Home key seek failed");
  click(surface, "qa-video--loop");
  const duration = media.status(video).duration;
  if (!media.status(video).looping || !media.seek(video, duration - 0.45)) { throw "Video loop setup failed"; }
  waitFor(host, () => media.status(video).position > duration - 0.7, "Video did not seek to the loop boundary");
  click(surface, "qa-video--play");
  waitFor(host, () => media.status(video).playing && media.status(video).position < 1.0, "Video did not loop");
  click(surface, "qa-video--play");
}

function checkAudio({ host, surface }, audio) {
  click(surface, "qa-audio--mute");
  if (!media.status(audio).muted) { throw "Audio mute control failed"; }
  click(surface, "qa-audio--volume");
  if (abs(media.status(audio).volume - 0.5) > 0.03) { throw "Audio volume control failed"; }
  click(surface, "qa-audio--play");
  waitFor(host, () => media.status(audio).position > 0.2, "Audio playback did not advance");
  click(surface, "qa-audio--play");
  waitFor(host, () => !media.status(audio).playing, "Audio did not pause");
  click(surface, "qa-audio--seek");
  waitFor(host, () => abs(media.status(audio).position - media.status(audio).duration / 2) < 0.25, "Audio timeline did not seek");
  click(surface, "qa-audio--restart");
  waitFor(host, () => media.status(audio).position < 0.2, "Audio restart did not seek to the beginning");
}

function checkPlayers(app, video, audio, shots) {
  const { host, surface } = app;
  waitFor(host, () => media.status(video).ready && media.status(audio).ready, "Media fixtures did not load");
  if (!media.status(video).hasVideo || !media.status(video).hasAudio || !media.status(audio).hasAudio || media.status(audio).hasVideo) {
    throw "The media fixtures exposed unexpected tracks";
  }
  checkVideo(app, video, shots);
  checkAudio(app, audio);
  click(surface, "qa-audio--play");
  click(surface, "tab-controls");
  updatePage(app);
  if (media.status(audio).playing || media.status(video).playing) { throw "Leaving the media page did not pause playback"; }
  print("Native video frames, play and pause, timeline, loop, mute, volume, and media tab cleanup passed");
}

export function smokeMedia(app, shots) {
  if (!media.supported()) { return; }
  const { video, audio, videoError, audioError } = app.players;
  if (video === null) { throw videoError; }
  if (audio === null) { throw audioError; }
  checkPlayers(app, video, audio, shots);
}
