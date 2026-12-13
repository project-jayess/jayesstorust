#![cfg(target_os = "linux")]

use crate::jayess_media::{Command, Status};
use crate::jayess_media_linux_control::{bind, seek, Control, Transport};
use crate::jayess_media_linux_frame::{next, sink};
use crate::jayess_skia_raster::RasterSurface;
use gst::prelude::*;
use gst_app::AppSink;
use std::{path::Path, rc::Rc, sync::Arc};

pub(crate) struct Playback {
    playbin: gst::Element,
    video: Option<AppSink>,
    control: Arc<Control>,
}

impl Playback {
    pub(crate) fn open(path: &Path, video: bool) -> Result<Self, String> {
        gst::init().map_err(|error| error.to_string())?;
        let uri = gst::glib::filename_to_uri(path, None).map_err(|error| error.to_string())?;
        let playbin = gst::ElementFactory::make("playbin")
            .property("uri", uri.as_str())
            .build().map_err(|error| error.to_string())?;
        playbin.set_property_from_str("flags", if video { "audio+video+soft-volume" } else { "audio+soft-volume" });
        let video = if video { Some(sink()?) } else { None };
        if let Some(sink) = &video { playbin.set_property("video-sink", sink); }
        let control = bind(&playbin)?;
        let session = Self { playbin, video, control };
        session.playbin.set_state(gst::State::Paused).map_err(|error| error.to_string())?;
        Ok(session)
    }

    pub(crate) fn status(&self) -> Status {
        let Transport { ended, playing, looping, mut error, .. } = self.control.read();
        let initialized = matches!(self.playbin.current_state(), gst::State::Paused | gst::State::Playing);
        let has_audio = self.playbin.property::<i32>("n-audio") > 0;
        let has_video = self.video.is_some() && self.playbin.property::<i32>("n-video") > 0;
        let requested_track = if self.video.is_some() { has_video } else { has_audio };
        if initialized && !requested_track && error.is_empty() {
            error = if self.video.is_some() { "No playable video track" } else { "No playable audio track" }.into();
        }
        Status { open: true, ready: initialized && requested_track && error.is_empty(), ended, has_audio, has_video,
            error: Rc::from(error), position: seconds(self.playbin.query_position()), duration: seconds(self.playbin.query_duration()),
            playing: playing && !ended && self.playbin.current_state() == gst::State::Playing,
            muted: self.playbin.property("mute"), volume: self.playbin.property("volume"), looping }
    }

    pub(crate) fn command(&self, command: Command) -> bool {
        let _operation = self.control.operations.lock().unwrap();
        match command {
            Command::Play => {
                if self.control.read().ended && seek(&self.playbin, gst::ClockTime::ZERO).is_err() { return false; }
                if self.playbin.set_state(gst::State::Playing).is_err() { return false; }
                self.control.update(|state| { state.playing = true; state.ended = false; });
            }
            Command::Pause => {
                if self.playbin.set_state(gst::State::Paused).is_err() { return false; }
                self.control.update(|state| state.playing = false);
            }
            Command::Seek(position) if position.is_finite() => {
                let Some(duration) = self.playbin.query_duration::<gst::ClockTime>() else { return false; };
                let target = ((position.max(0.0) * 1_000_000_000.0) as u64).min(duration.nseconds());
                if seek(&self.playbin, gst::ClockTime::from_nseconds(target)).is_err() { return false; }
                self.control.update(|state| state.ended = false);
            }
            Command::Volume(value) if value.is_finite() => self.playbin.set_property("volume", value.clamp(0.0, 1.0)),
            Command::Mute(value) => self.playbin.set_property("mute", value),
            Command::Loop(value) => self.control.update(|state| state.looping = value),
            _ => return false,
        }
        true
    }

    pub(crate) fn frame(&mut self) -> Result<Option<RasterSurface>, String> {
        let Some(sink) = &self.video else { return Ok(None); };
        next(sink, self.playbin.current_state() == gst::State::Playing)
    }
}

impl Drop for Playback {
    fn drop(&mut self) {
        let _operation = self.control.operations.lock().unwrap();
        self.control.update(|state| state.playing = false);
        if let Some(bus) = self.playbin.bus() { bus.unset_sync_handler(); }
        let _ = self.playbin.set_state(gst::State::Null);
    }
}

fn seconds(time: Option<gst::ClockTime>) -> f64 {
    time.map_or(0.0, |time| time.nseconds() as f64 / 1_000_000_000.0)
}
