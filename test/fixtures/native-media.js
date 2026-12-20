import * as media from "jayess:media";
import { get, mutable, push } from "jayess:array";
import { argv } from "jayess:process";
import { waitSync } from "jayess:async";
import { sleep } from "jayess:timers";
import { millis } from "jayess:time";
import { length } from "jayess:bytes";

function advances(audio, from, failure) {
  const deadline = millis() + 3000;
  while (millis() < deadline) {
    const state = media.status(audio);
    if (state.playing && state.position >= from + 0.12) { return; }
    waitSync(sleep(15));
  }
  const state = media.status(audio);
  throw `${failure}, position ${from} to ${state.position}, playing ${state.playing}, ended ${state.ended}`;
}

function checkLiveSettings(audio) {
  const beforeSpeed = media.status(audio).position;
  if (!media.setPlaybackRate(audio, 1.5) || !media.status(audio).playing) {
    throw "Could not change speed while keeping audio playing";
  }
  advances(audio, beforeSpeed, "Changing speed interrupted playback");
  const beforeLoop = media.status(audio).position;
  if (!media.setLoop(audio, true)) { throw "Could not enable looping during playback"; }
  advances(audio, beforeLoop, "Enabling loop interrupted playback");
  const beforeUnloop = media.status(audio).position;
  if (!media.setLoop(audio, false)) { throw "Could not disable looping during playback"; }
  advances(audio, beforeUnloop, "Disabling loop interrupted playback");
}

function checkLoopBoundary(audio) {
  const nearEnd = media.status(audio).duration - 0.65;
  if (!media.setLoop(audio, true) || !media.seek(audio, nearEnd)) { throw "Loop setup failed"; }
  advances(audio, nearEnd, "Playback did not resume after seeking");
  if (!media.setPlaybackRate(audio, 1.25)) { throw "Could not change speed near the loop boundary"; }
  const deadline = millis() + 3000;
  while (millis() < deadline) {
    const state = media.status(audio);
    if (state.playing && state.position < 1 && state.playbackRate === 1.25) { return; }
    waitSync(sleep(15));
  }
  const playback = media.status(audio);
  throw `Audio did not loop at the updated speed. Position ${playback.position}, rate ${playback.playbackRate}, playing ${playback.playing}`;
}

function checkPlaybackRate(audio) {
  if (!media.pause(audio)) { throw "Could not pause audio"; }
  if (!media.setPlaybackRate(audio, 1.25) || !media.setLoop(audio, true)
      || !media.setLoop(audio, false) || media.status(audio).playing) {
    throw "Changing a paused player's settings resumed playback";
  }
  if (!media.setPlaybackRate(audio, 1.5) || media.setPlaybackRate(audio, 0)
      || !media.seek(audio, 0) || !media.play(audio)) {
    throw "Native playback rate command failed";
  }
  const deadline = millis() + 3000;
  while (media.status(audio).position < 0.2 && millis() < deadline) { waitSync(sleep(20)); }
  const from = media.status(audio).position;
  const started = millis();
  waitSync(sleep(420));
  const state = media.status(audio);
  const rate = (state.position - from) * 1000 / (millis() - started);
  if (state.playbackRate !== 1.5 || rate < 1.2 || rate > 1.8) {
    throw `Expected 1.5× playback after seeking, measured ${rate}`;
  }
}

function main() {
  const args = mutable([""]);
  for (const argument of argv()) { push(args, argument); }
  const video = media.openVideo(get(args, 2) ?? "");
  const audio = media.openAudio(get(args, 3) ?? "");
  try {
    media.setMuted(video, true);
    media.setMuted(audio, true);
    media.play(video);
    media.play(audio);
    var count = 0;
    for (var attempt = 0; attempt < 150; attempt++) {
      const frame = media.nextFrame(video);
      if (frame !== null) {
        if (frame.width <= 0 || frame.height <= 0 || length(frame.pixels) !== frame.width * frame.height * 4) {
          throw "Video frame did not contain tightly packed RGBA pixels";
        }
        count++;
      }
      if (count >= 4 && media.status(audio).position > 0.2) { break; }
      waitSync(sleep(20));
    }
    const state = media.status(audio);
    if (count < 4 || !media.status(video).hasVideo || !state.hasAudio || state.hasVideo || state.position <= 0.2) {
      throw "Native frames or audio did not advance";
    }
    checkLiveSettings(audio);
    checkLoopBoundary(audio);
    checkPlaybackRate(audio);
    if (!media.pause(video) || media.currentFrame(video) === null) { throw "Paused video lost its frame"; }
  } finally {
    media.close(audio);
    media.close(video);
  }
  if (media.status(video).open || media.nextFrame(video) !== null || media.currentFrame(video) !== null || media.play(audio)
      || media.setPlaybackRate(audio, 1)) { throw "Closed media stayed open"; }
  return 42;
}
