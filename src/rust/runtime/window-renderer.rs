use crate::jayess_window::{WindowHandle, WindowState};
use crate::jayess_window_event::named;
use std::{cell::RefCell, rc::Rc, time::Instant};

pub(crate) type Frame = Rc<RefCell<(f64, f64, f64, f64, f64, bool)>>;
pub(crate) type Draw = Rc<dyn Fn(WindowHandle, Frame) -> bool>;

pub(crate) struct Renderer {
    panel_width: f64,
    draw: Draw,
    previous: Option<Instant>,
}

pub(crate) fn panel(state: &WindowState, width: u32, height: u32) -> [u32; 4] {
    let Some(renderer) = &state.renderer else {
        return [0, 0, width, height];
    };
    let scale = state
        .view
        .as_ref()
        .map_or(1.0, |view| view.window.scale_factor());
    let panel = ((renderer.panel_width * scale).round() as u32).min(width.saturating_sub(1));
    [width - panel, 0, panel, height]
}

pub(crate) fn attach(handle: &WindowHandle, panel_width: f64, draw: Draw) -> bool {
    if !(1.0..=f64::from(i32::MAX)).contains(&panel_width) || panel_width.fract() != 0.0 {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            "attachRenderer requires a positive integer panel width".to_owned(),
        )));
    }
    let mut state = handle.borrow_mut();
    if state.closing || state.rendering || state.renderer.is_some() {
        return false;
    }
    let Some(view) = &mut state.view else {
        return false;
    };
    view.presenter = None;
    view.window.request_redraw();
    state.render_queue.release();
    state.renderer = Some(Renderer {
        panel_width,
        draw,
        previous: None,
    });
    true
}

pub(crate) fn active(state: &WindowState) -> bool {
    state.visible
        && !state.closing
        && !state.rendering
        && state.renderer.is_some()
        && state
            .view
            .as_ref()
            .is_some_and(|view| view.window.is_minimized() != Some(true))
}

fn frame(state: &WindowState, delta: f64, closing: bool) -> Option<Frame> {
    let view = state.view.as_ref()?;
    let size = view.window.inner_size();
    if !closing && (size.width == 0 || size.height == 0) {
        return None;
    }
    Some(Rc::new(RefCell::new((
        f64::from(size.width),
        f64::from(size.height),
        f64::from(panel(state, size.width, size.height)[0]),
        view.window.scale_factor(),
        delta,
        closing,
    ))))
}

struct Rendering<'a>(&'a WindowHandle);

impl Drop for Rendering<'_> {
    fn drop(&mut self) {
        self.0.borrow_mut().rendering = false;
    }
}

pub(crate) fn draw(handle: &WindowHandle, now: Instant) {
    let (run, frame) = {
        let mut state = handle.borrow_mut();
        if !active(&state) {
            return;
        }
        let renderer = state.renderer.as_mut().expect("active renderer");
        let delta = renderer
            .previous
            .replace(now)
            .map_or(0.0, |previous| now.duration_since(previous).as_secs_f64());
        let run = renderer.draw.clone();
        let Some(frame) = frame(&state, delta, false) else {
            return;
        };
        state.rendering = true;
        (run, frame)
    };
    let _rendering = Rendering(handle);
    if run(handle.clone(), frame) {
        let mut state = handle.borrow_mut();
        state.frame_clock.presented(Instant::now());
        state.events.push_back(named("presented"));
    }
}

pub(crate) fn detach(handle: &WindowHandle) -> bool {
    let (renderer, frame) = {
        let mut state = handle.borrow_mut();
        if state.rendering || state.renderer.is_none() {
            return false;
        }
        let frame = frame(&state, 0.0, true);
        let renderer = state.renderer.take().expect("attached renderer");
        if let Some(view) = &state.view {
            view.window.request_redraw();
        }
        state.rendering = true;
        (renderer, frame)
    };
    let _rendering = Rendering(handle);
    if let Some(frame) = frame {
        (renderer.draw)(handle.clone(), frame);
    }
    true
}
