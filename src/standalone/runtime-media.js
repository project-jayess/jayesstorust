export const runtimeMedia = `
use crate::jayess_media::{MediaHandle, State as MediaState};
use crate::jayess_media_frame::VideoFrame;

fn desktop_media(value: &V) -> MediaHandle { native_payload(value, "nativeMedia") }
fn desktop_media_value(value: MediaHandle) -> V { V::native_shared("nativeMedia", value) }

fn desktop_optionalVideoFrame_value(value: Option<VideoFrame>) -> V {
    value.map_or(V::Null, |frame| {
        let (width, height, pixels) = &*frame.borrow();
        V::record(vec![("width", V::Number(*width)), ("height", V::Number(*height)), ("pixels", V::Bytes(pixels.clone()))])
    })
}

fn desktop_mediaStatus_value(value: MediaState) -> V {
    let (open, ready, position, duration, playing, ended, muted, volume, looping, has_audio, has_video, error, playback_rate) =
        &*value.borrow();
    V::record(vec![
        ("open", V::Bool(*open)), ("ready", V::Bool(*ready)), ("position", V::Number(*position)),
        ("duration", V::Number(*duration)), ("playing", V::Bool(*playing)), ("ended", V::Bool(*ended)),
        ("muted", V::Bool(*muted)), ("volume", V::Number(*volume)), ("looping", V::Bool(*looping)),
        ("hasAudio", V::Bool(*has_audio)), ("hasVideo", V::Bool(*has_video)), ("error", V::Text(error.clone())),
        ("playbackRate", V::Number(*playback_rate)),
    ])
}

`;
