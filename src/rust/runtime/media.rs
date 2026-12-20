use crate::jayess_media_frame::VideoFrame;
use std::{cell::RefCell, path::Path, rc::Rc};

#[cfg(windows)]
use crate::jayess_media_windows::Playback;
#[cfg(target_os = "linux")]
use crate::jayess_media_linux::Playback;
#[cfg(not(any(windows, target_os = "linux")))]
use unsupported::Playback;

pub(crate) type MediaHandle = Rc<RefCell<Session>>;
pub(crate) type State = Rc<RefCell<(bool, bool, f64, f64, bool, bool, bool, f64, bool, bool, bool, Rc<str>, f64)>>;

pub(crate) struct Session {
    playback: Option<Playback>,
    frame: Option<VideoFrame>,
    frame_error: Rc<str>,
}

#[derive(Default)]
pub(crate) struct Status {
    pub(crate) open: bool,
    pub(crate) ready: bool,
    pub(crate) position: f64,
    pub(crate) duration: f64,
    pub(crate) playing: bool,
    pub(crate) ended: bool,
    pub(crate) muted: bool,
    pub(crate) volume: f64,
    pub(crate) looping: bool,
    pub(crate) has_audio: bool,
    pub(crate) has_video: bool,
    pub(crate) error: Rc<str>,
    pub(crate) playback_rate: f64,
}

pub(crate) enum Command {
    Play,
    Pause,
    Seek(f64),
    Volume(f64),
    Mute(bool),
    Loop(bool),
    PlaybackRate(f64),
}

pub(crate) fn supported() -> bool { cfg!(any(windows, target_os = "linux")) }

pub(crate) fn open_video(path: Rc<str>) -> MediaHandle { open(&path, true) }
pub(crate) fn open_audio(path: Rc<str>) -> MediaHandle { open(&path, false) }

pub(crate) fn create_player() -> MediaHandle {
    player(None, Rc::from(""))
}

fn player(playback: Option<Playback>, frame_error: Rc<str>) -> MediaHandle {
    Rc::new(RefCell::new(Session { playback, frame: None, frame_error }))
}

pub(crate) fn resolve_source(path: Rc<str>) -> Rc<str> {
    if Path::new(path.as_ref()).is_absolute() { return path; }
    let program = std::env::current_exe().unwrap_or_else(|error| fail(&error.to_string()));
    let directory = program.parent().unwrap_or_else(|| fail("executable has no parent directory"));
    Rc::from(directory.join(path.as_ref()).to_string_lossy().as_ref())
}

fn open(path: &str, video: bool) -> MediaHandle {
    let playback = open_playback(path, video).unwrap_or_else(|error| fail(&error));
    player(Some(playback), Rc::from(""))
}

fn open_playback(path: &str, video: bool) -> Result<Playback, String> {
    if !supported() { return Err("native playback is unavailable on this platform".into()); }
    let file = std::fs::canonicalize(path).map_err(|error| error.to_string())?;
    if !file.is_file() { return Err("expected a regular media file".into()); }
    Playback::open(&file, video).map_err(|error| error.to_string())
}

pub(crate) fn replace_source(handle: MediaHandle, path: Rc<str>, video: bool) -> bool {
    close(handle.clone());
    if path.is_empty() { return true; }
    match open_playback(&path, video) {
        Ok(playback) => {
            handle.borrow_mut().playback = Some(playback);
            true
        }
        Err(error) => {
            handle.borrow_mut().frame_error = Rc::from(format!("media.open: {error}"));
            false
        }
    }
}

pub(crate) fn close(handle: MediaHandle) {
    let mut handle = handle.borrow_mut();
    drop(handle.playback.take());
    handle.frame = None;
    handle.frame_error = Rc::from("");
}

pub(crate) fn status(handle: MediaHandle) -> State {
    let handle = handle.borrow();
    let value = handle.playback.as_ref().map_or_else(
        || Status { playback_rate: 1.0, ..Status::default() }, Playback::status,
    );
    let error = if value.error.is_empty() { handle.frame_error.clone() } else { value.error };
    Rc::new(RefCell::new((value.open, value.ready, value.position, value.duration, value.playing,
        value.ended, value.muted, value.volume, value.looping, value.has_audio, value.has_video, error, value.playback_rate)))
}

pub(crate) fn next_frame(handle: MediaHandle) -> Option<VideoFrame> {
    let mut handle = handle.borrow_mut();
    let playback = handle.playback.as_mut()?;
    match playback.frame() {
        Ok(Some(frame)) => {
            handle.frame = Some(frame.clone());
            handle.frame_error = Rc::from("");
            Some(frame)
        }
        Ok(None) => None,
        Err(error) => { handle.frame_error = Rc::from(format!("Video frame: {error}")); None }
    }
}

pub(crate) fn current_frame(handle: MediaHandle) -> Option<VideoFrame> {
    handle.borrow().frame.clone()
}

fn command(handle: MediaHandle, action: Command) -> bool {
    handle.borrow().playback.as_ref().is_some_and(|playback| playback.command(action))
}

pub(crate) fn play(handle: MediaHandle) -> bool { command(handle, Command::Play) }
pub(crate) fn pause(handle: MediaHandle) -> bool { command(handle, Command::Pause) }
pub(crate) fn seek(handle: MediaHandle, value: f64) -> bool { command(handle, Command::Seek(value)) }
pub(crate) fn volume(handle: MediaHandle, value: f64) -> bool { command(handle, Command::Volume(value)) }
pub(crate) fn mute(handle: MediaHandle, value: bool) -> bool { command(handle, Command::Mute(value)) }
pub(crate) fn looping(handle: MediaHandle, value: bool) -> bool { command(handle, Command::Loop(value)) }
pub(crate) fn playback_rate(handle: MediaHandle, value: f64) -> bool {
    value.is_finite() && value > 0.0 && command(handle, Command::PlaybackRate(value))
}

fn fail(message: &str) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", format!("media.open: {message}"))))
}

#[cfg(not(any(windows, target_os = "linux")))]
mod unsupported {
    use super::{Command, VideoFrame, Status};
    use std::path::Path;

    pub(super) enum Playback {}

    impl Playback {
        pub(super) fn open(_: &Path, _: bool) -> Result<Self, &'static str> { Err("native playback is unavailable on this platform") }
        pub(super) fn status(&self) -> Status { match *self {} }
        pub(super) fn command(&self, _: Command) -> bool { match *self {} }
        pub(super) fn frame(&mut self) -> Result<Option<VideoFrame>, String> { match *self {} }
    }
}
