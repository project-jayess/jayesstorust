#![cfg(target_os = "linux")]

use gst::prelude::*;
use std::sync::{Arc, Mutex};

#[derive(Clone)]
pub(crate) struct Transport {
    pub(crate) playing: bool,
    pub(crate) looping: bool,
    pub(crate) ended: bool,
    pub(crate) error: String,
    pub(crate) playback_rate: f64,
    revision: u64,
}

impl Default for Transport {
    fn default() -> Self {
        Self {
            playing: false, looping: false, ended: false, error: String::new(),
            playback_rate: 1.0, revision: 0,
        }
    }
}

#[derive(Default)]
pub(crate) struct Control {
    pub(crate) operations: Mutex<()>,
    state: Mutex<Transport>,
}

impl Control {
    pub(crate) fn read(&self) -> Transport { self.state.lock().unwrap().clone() }

    pub(crate) fn update(&self, edit: impl FnOnce(&mut Transport)) {
        let mut state = self.state.lock().unwrap();
        edit(&mut state);
        state.revision = state.revision.wrapping_add(1);
    }

    pub(crate) fn configure(&self, edit: impl FnOnce(&mut Transport)) {
        // An already queued loop reads the latest settings when it restarts.
        edit(&mut self.state.lock().unwrap());
    }

    fn end(&self) -> Option<u64> {
        let mut state = self.state.lock().unwrap();
        state.ended = true;
        (state.playing && state.looping).then_some(state.revision)
    }
}

pub(crate) fn bind(playbin: &gst::Element) -> Result<Arc<Control>, String> {
    let bus = playbin.bus().ok_or("GStreamer playback has no event bus")?;
    let control = Arc::new(Control::default());
    let handler = control.clone();
    let player = playbin.downgrade();
    bus.set_sync_handler(move |_, message| {
        match message.view() {
            gst::MessageView::Error(error) => {
                handler.update(|state| {
                    state.error = error.error().to_string();
                    state.playing = false;
                });
            }
            gst::MessageView::Eos(_) => {
                if let (Some(revision), Some(player)) = (handler.end(), player.upgrade()) {
                    let control = handler.clone();
                    // A streaming thread must hand seek and state changes to another thread.
                    player.call_async(move |player| restart(player, &control, revision));
                }
            }
            _ => (),
        }
        gst::BusSyncReply::Drop
    });
    Ok(control)
}

fn restart(player: &gst::Element, control: &Control, revision: u64) {
    let _operation = control.operations.lock().unwrap();
    let state = control.read();
    if state.revision == revision && state.ended && state.playing && state.looping {
        match seek(player, gst::ClockTime::ZERO, state.playback_rate) {
            Ok(()) => control.update(|state| state.ended = false),
            Err(error) => control.update(|state| {
                state.error = format!("GStreamer loop: {error}");
                state.playing = false;
            }),
        }
    }
}

pub(crate) fn seek(player: &gst::Element, position: gst::ClockTime, rate: f64) -> Result<(), gst::glib::BoolError> {
    player.seek(
        rate,
        gst::SeekFlags::FLUSH | gst::SeekFlags::ACCURATE,
        gst::SeekType::Set,
        position,
        gst::SeekType::None,
        gst::ClockTime::NONE,
    )
}
