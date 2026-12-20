#![cfg(windows)]

use crate::jayess_media::{Command, Status};
use crate::jayess_media_windows_frame::Frames;
use crate::jayess_media_windows_platform::{engine, Platform};
use crate::jayess_media_frame::VideoFrame;
use jayess_windows::{
    core::{BSTR, HSTRING, Interface, PCWSTR, Result},
    Win32::Media::MediaFoundation::{
        IMFMediaEngine, IMFMediaEngineEx, MFCreateFile, MF_ACCESSMODE_READ, MF_FILEFLAGS_NONE,
        MF_MEDIA_ENGINE_PRELOAD_AUTOMATIC, MF_MEDIA_ENGINE_READY_HAVE_METADATA, MF_OPENMODE_FAIL_IF_NOT_EXIST,
    },
};
use std::{path::Path, rc::Rc, sync::{atomic::{AtomicBool, Ordering}, Arc}};

pub(crate) struct Playback {
    engine: IMFMediaEngine,
    frames: Option<Frames>,
    redraw: Arc<AtomicBool>,
    _platform: Platform,
}

impl Playback {
    pub(crate) fn open(path: &Path, video: bool) -> Result<Self> {
        let platform = Platform::start()?;
        let frames = if video { Some(Frames::new()?) } else { None };
        let redraw = Arc::new(AtomicBool::new(false));
        let engine = engine(video, redraw.clone())?;
        let playback = Self { engine, frames, redraw, _platform: platform };
        playback.load(path)?;
        Ok(playback)
    }

    fn load(&self, path: &Path) -> Result<()> {
        let filename = HSTRING::from(path.as_os_str());
        let hint = BSTR::from(path.file_name().and_then(|name| name.to_str()).unwrap_or("media"));
        unsafe {
            let stream = MFCreateFile(MF_ACCESSMODE_READ, MF_OPENMODE_FAIL_IF_NOT_EXIST,
                MF_FILEFLAGS_NONE, PCWSTR(filename.as_ptr()))?;
            self.engine.SetPreload(MF_MEDIA_ENGINE_PRELOAD_AUTOMATIC)?;
            self.engine.cast::<IMFMediaEngineEx>()?.SetSourceFromByteStream(&stream, &hint)
        }
    }

    pub(crate) fn status(&self) -> Status {
        let engine = &self.engine;
        unsafe {
            let metadata = engine.GetReadyState() >= MF_MEDIA_ENGINE_READY_HAVE_METADATA.0 as u16;
            let has_audio = engine.HasAudio().as_bool();
            let has_video = self.frames.is_some() && engine.HasVideo().as_bool();
            let ready = metadata && if self.frames.is_some() { has_video } else { has_audio };
            let error = engine.GetError().ok().and_then(|error| {
                let code = error.GetErrorCode();
                (code != 0).then(|| {
                    error.GetExtendedErrorCode().err().map_or_else(|| format!("Media Foundation error {code}"), |error| error.to_string())
                })
            });
            let error = match error {
                Some(error) => Rc::from(error),
                None if metadata && !ready => Rc::from(if self.frames.is_some() { "No playable video track" } else { "No playable audio track" }),
                None => Rc::from(""),
            };
            let ended = engine.IsEnded().as_bool();
            Status { open: true, ready, ended, has_audio, has_video, error,
                position: clock_time(engine.GetCurrentTime()), duration: clock_time(engine.GetDuration()),
                playing: ready && !engine.IsPaused().as_bool() && !ended,
                muted: engine.GetMuted().as_bool(), volume: engine.GetVolume(), looping: engine.GetLoop().as_bool(),
                playback_rate: engine.GetPlaybackRate() }
        }
    }

    pub(crate) fn command(&self, command: Command) -> bool {
        let engine = &self.engine;
        unsafe {
            match command {
                Command::Play => {
                    if engine.IsEnded().as_bool() && engine.SetCurrentTime(0.0).is_err() { return false; }
                    engine.Play()
                }
                Command::Pause => engine.Pause(),
                Command::Seek(position) if position.is_finite() => {
                    let duration = clock_time(engine.GetDuration());
                    if duration == 0.0 { return false; }
                    engine.SetCurrentTime(position.clamp(0.0, duration))
                }
                Command::Volume(value) if value.is_finite() => engine.SetVolume(value.clamp(0.0, 1.0)),
                Command::Mute(value) => engine.SetMuted(value),
                Command::Loop(value) => engine.SetLoop(value),
                Command::PlaybackRate(value) => change_rate(engine, value),
                _ => return false,
            }.is_ok()
        }
    }

    pub(crate) fn frame(&mut self) -> Result<Option<VideoFrame>> {
        let Some(frames) = &mut self.frames else { return Ok(None); };
        let force = self.redraw.swap(false, Ordering::AcqRel);
        frames.next(&self.engine, force)
    }
}

impl Drop for Playback {
    fn drop(&mut self) {
        let _ = unsafe { self.engine.Shutdown() };
    }
}

fn clock_time(value: f64) -> f64 {
    if value.is_finite() { value.max(0.0) } else { 0.0 }
}

fn change_rate(engine: &IMFMediaEngine, rate: f64) -> Result<()> {
    unsafe {
        let previous = engine.GetDefaultPlaybackRate();
        // Play and seek restart Media Foundation at the default rate.
        engine.SetDefaultPlaybackRate(rate)?;
        let result = engine.SetPlaybackRate(rate);
        if result.is_err() {
            let _ = engine.SetDefaultPlaybackRate(previous);
        }
        result
    }
}
