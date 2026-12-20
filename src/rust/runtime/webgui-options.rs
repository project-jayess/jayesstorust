use crate::jayess_window;
use std::rc::Rc;
use winit::{
    dpi::PhysicalPosition,
    window::{WindowAttributes, WindowButtons, WindowLevel},
};

pub(crate) type Options = (
    Option<Rc<str>>,
    Option<f64>,
    Option<f64>,
    Option<bool>,
    Option<f64>,
    Option<f64>,
    Option<f64>,
    Option<bool>,
    Option<bool>,
    Option<bool>,
    Option<bool>,
    Option<bool>,
);

pub(crate) fn resolve(options: Options) -> Result<(WindowAttributes, f64), &'static str> {
    let (title, width, height, frame, x, y, opacity, top, resizable, minimize, maximize, close) =
        options;
    let opacity = opacity.unwrap_or(1.0);
    if !(0.0..=1.0).contains(&opacity) {
        return Err("opacity must be a number between 0 and 1");
    }
    let mut buttons = WindowButtons::all();
    buttons.set(WindowButtons::MINIMIZE, minimize.unwrap_or(true));
    buttons.set(WindowButtons::MAXIMIZE, maximize.unwrap_or(true));
    buttons.set(WindowButtons::CLOSE, close.unwrap_or(true));
    let level = if top.unwrap_or(false) {
        WindowLevel::AlwaysOnTop
    } else {
        WindowLevel::Normal
    };
    let mut window = jayess_window::attributes((
        title.unwrap_or_else(|| Rc::from("Jayess")),
        width.unwrap_or(1024.0),
        height.unwrap_or(720.0),
        frame.unwrap_or(true),
    ))
    .with_resizable(resizable.unwrap_or(true))
    .with_enabled_buttons(buttons)
    .with_window_level(level);
    if x.is_some() || y.is_some() {
        window = window.with_position(PhysicalPosition::new(coordinate(x)?, coordinate(y)?));
    }
    Ok((window, opacity))
}

fn coordinate(value: Option<f64>) -> Result<i32, &'static str> {
    let value = value.unwrap_or(0.0);
    if value.fract() == 0.0 && (f64::from(i32::MIN)..=f64::from(i32::MAX)).contains(&value) {
        Ok(value as i32)
    } else {
        Err("x and y must be signed 32-bit integers")
    }
}
