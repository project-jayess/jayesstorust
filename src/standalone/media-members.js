import { join, mutable } from "jayess:array";
import { desktopMembers, desktopOperation as op, emitDesktopAdapters } from "./desktop-adapters.js";
import { runtimeMedia } from "./runtime-media.js";

function operations() {
  return [
    op("supported", "media::supported", "boolean", ""),
    op("openVideo", "media::open_video", "media", "string"),
    op("openAudio", "media::open_audio", "media", "string"),
    op("createPlayer", "media::create_player", "media", ""),
    op("replaceSource", "media::replace_source", "boolean", "media string boolean"),
    op("resolveSource", "media::resolve_source", "string", "string"),
    op("status", "media::status", "mediaStatus", "media"),
    op("play", "media::play", "boolean", "media"),
    op("pause", "media::pause", "boolean", "media"),
    op("seek", "media::seek", "boolean", "media number"),
    op("setVolume", "media::volume", "boolean", "media number"),
    op("setMuted", "media::mute", "boolean", "media boolean"),
    op("setLoop", "media::looping", "boolean", "media boolean"),
    op("setPlaybackRate", "media::playback_rate", "boolean", "media number"),
    op("nextFrame", "media::next_frame", "optionalVideoFrame", "media"),
    op("currentFrame", "media::current_frame", "optionalVideoFrame", "media"),
    op("close", "media::close", "null", "media"),
  ];
}

export function mediaMembers() {
  return desktopMembers("media", operations(), mutable(["native-media"]));
}

export function emitMediaRuntime() { return join([runtimeMedia, emitDesktopAdapters("media", operations())], ""); }
