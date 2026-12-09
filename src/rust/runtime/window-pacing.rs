use crate::jayess_window::WindowHandle;
use std::{
    collections::VecDeque,
    time::{Duration, Instant},
};

const SAMPLE: Duration = Duration::from_secs(1);

pub(crate) struct FrameClock {
    target: f64,
    interval: Duration,
    last_tick: Option<Instant>,
    presents: VecDeque<Instant>,
}

impl Default for FrameClock {
    fn default() -> Self {
        Self {
            target: 60.0,
            interval: Duration::from_secs_f64(1.0 / 60.0),
            last_tick: None,
            presents: VecDeque::new(),
        }
    }
}

impl FrameClock {
    pub(crate) fn wait(&self, now: Instant) -> Duration {
        self.last_tick.map_or(Duration::ZERO, |last| {
            self.interval
                .saturating_sub(now.saturating_duration_since(last))
        })
    }

    pub(crate) fn tick(&mut self, now: Instant) {
        self.last_tick = Some(now);
    }

    pub(crate) fn presented(&mut self, now: Instant) {
        self.expire(now);
        if self.presents.len() == 512 {
            self.presents.pop_front();
        }
        self.presents.push_back(now);
    }

    fn expire(&mut self, now: Instant) {
        while self
            .presents
            .front()
            .is_some_and(|first| now.duration_since(*first) > SAMPLE)
        {
            self.presents.pop_front();
        }
    }
}

pub(crate) fn set_fps(handle: WindowHandle, fps: f64) {
    let interval = Duration::try_from_secs_f64(1.0 / fps)
        .ok()
        .filter(|interval| !interval.is_zero())
        .unwrap_or_else(|| panic!("window.setFps requires a positive finite frame rate"));
    let mut state = handle.borrow_mut();
    state.frame_clock.target = fps;
    state.frame_clock.interval = interval;
}

pub(crate) fn current_fps(handle: WindowHandle) -> f64 {
    handle.borrow().frame_clock.target
}

pub(crate) fn measured_fps(handle: WindowHandle) -> f64 {
    let mut state = handle.borrow_mut();
    let clock = &mut state.frame_clock;
    clock.expire(Instant::now());
    let Some((first, last)) = clock.presents.front().zip(clock.presents.back()) else {
        return 0.0;
    };
    let span = last.duration_since(*first).as_secs_f64();
    if span > 0.0 {
        (clock.presents.len() - 1) as f64 / span
    } else {
        0.0
    }
}
