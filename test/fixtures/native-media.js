import * as media from "jayess:media";
import { get, mutable, push } from "jayess:array";
import { argv } from "jayess:process";
import { waitSync } from "jayess:async";
import { sleep } from "jayess:timers";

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
      if (media.nextFrame(video) !== null) { count++; }
      if (count >= 4 && media.status(audio).position > 0.2) { break; }
      waitSync(sleep(20));
    }
    const state = media.status(audio);
    if (count < 4 || !media.status(video).hasVideo || !state.hasAudio || state.hasVideo || state.position <= 0.2) {
      throw "Native frames or audio did not advance";
    }
  } finally {
    media.close(audio);
    media.close(video);
  }
  if (media.status(video).open || media.nextFrame(video) !== null || media.play(audio)) { throw "Closed media stayed open"; }
  return 42;
}
