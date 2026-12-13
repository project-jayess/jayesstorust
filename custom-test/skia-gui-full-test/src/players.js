import * as media from "jayess:media";
import { join } from "jayess:path";

function openPlayer(path, video) {
  if (!media.supported()) { return { player: null, error: "Native playback is available on Windows and Linux." }; }
  try {
    const player = video ? media.openVideo(path) : media.openAudio(path);
    media.setMuted(player, video);
    media.setVolume(player, video ? 0.3 : 0.35);
    return { player, error: "" };
  } catch (error) {
    return { player: null, error };
  }
}

export function openPlayers(directory) {
  const video = openPlayer(join(directory, "video.mp4"), true);
  const audio = openPlayer(join(directory, "audio.wav"), false);
  return { video: video.player, videoError: video.error, audio: audio.player, audioError: audio.error };
}

export function pausePlayers({ video, audio }) {
  if (video !== null) { media.pause(video); }
  if (audio !== null) { media.pause(audio); }
}

export function closePlayers({ video, audio }) {
  if (video !== null) { media.close(video); }
  if (audio !== null) { media.close(audio); }
}
