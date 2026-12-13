use crate::jayess_canvas_state::CanvasState;
use crate::jayess_raster_frames::RasterFrames;
use skia_safe::{BlendMode, Canvas, Color, EncodedImageFormat, Image, Paint, Rect, Surface};
use std::{
    any::Any,
    cell::RefCell,
    fs,
    ops::{Deref, DerefMut},
    rc::Rc,
};

pub(crate) type RasterSurface = Rc<RefCell<Raster>>;
type Channels = (f64, f64, f64, f64);
type Readback = Box<dyn FnMut(&mut Surface) -> Option<Image>>;

pub(crate) struct SurfaceDevice {
    pub(crate) name: &'static str,
    pub(crate) readback: Readback,
}

pub(crate) struct Raster {
    // Drop the surface before releasing its device.
    surface: Surface,
    device: Option<SurfaceDevice>,
    pub(crate) state: CanvasState,
    attachment: Option<Rc<dyn Any>>,
    attachment_changed: bool,
    pub(crate) frames: RasterFrames,
}

impl Raster {
    pub(crate) fn device_backed(&self) -> bool {
        self.device.is_some()
    }

    pub(crate) fn draw(&mut self, paint: impl FnOnce(&Canvas)) {
        self.state.current().draw(self.canvas(), paint);
    }

    pub(crate) fn attach<T: Any>(&mut self, value: Rc<T>) {
        self.replace_attachment(value);
        self.attachment_changed = false;
    }

    pub(crate) fn replace_attachment<T: Any>(&mut self, value: Rc<T>) {
        self.attachment = Some(value);
    }

    pub(crate) fn attachment<T: Any>(&self) -> Option<Rc<T>> {
        Rc::downcast(self.attachment.as_ref()?.clone()).ok()
    }

    pub(crate) fn attachment_changed(&self) -> bool {
        self.attachment_changed
    }

    pub(crate) fn canvas(&mut self) -> &Canvas {
        self.attachment_changed = true;
        self.frames.dirty();
        self.surface.canvas()
    }

    fn try_snapshot(&mut self) -> Option<Image> {
        match &mut self.device {
            Some(device) => (device.readback)(&mut self.surface),
            None => Some(self.surface.image_snapshot()),
        }
    }

    pub(crate) fn snapshot(&mut self) -> Image {
        self.try_snapshot().unwrap_or_else(|| {
            std::panic::resume_unwind(Box::new((
                "jayess:throw",
                "Skia surface readback failed".to_owned(),
            )))
        })
    }
}

impl Deref for Raster {
    type Target = Surface;

    fn deref(&self) -> &Self::Target {
        &self.surface
    }
}

impl DerefMut for Raster {
    fn deref_mut(&mut self) -> &mut Self::Target {
        &mut self.surface
    }
}

pub(crate) fn create_canvas(width: f64, height: f64) -> RasterSurface {
    create_image(width, height, (0.0, 0.0, 0.0, 0.0))
}

pub(crate) fn create_image(width: f64, height: f64, background: Channels) -> RasterSurface {
    let surface = Surface::new_raster_n32_premul(dimensions(width, height))
        .expect("Jayess image could not allocate a Skia surface");
    from_surface(surface, None, background)
}

pub(crate) fn from_surface(
    mut surface: Surface,
    device: Option<SurfaceDevice>,
    background: Channels,
) -> RasterSurface {
    surface.canvas().clear(color(background));
    Rc::new(RefCell::new(Raster {
        surface,
        device,
        state: CanvasState::default(),
        attachment: None,
        attachment_changed: false,
        frames: RasterFrames::default(),
    }))
}

pub(crate) fn backend(surface: RasterSurface) -> Rc<str> {
    let surface = surface.borrow();
    Rc::from(surface.device.as_ref().map_or("software", |device| device.name))
}

pub(crate) fn width(surface: RasterSurface) -> f64 {
    f64::from(surface.borrow().width())
}

pub(crate) fn height(surface: RasterSurface) -> f64 {
    f64::from(surface.borrow().height())
}

pub(crate) fn clear(surface: RasterSurface, channels: Channels) -> RasterSurface {
    surface.borrow_mut().canvas().clear(color(channels));
    surface
}

pub(crate) fn fill_rect(
    surface: RasterSurface,
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    channels: Channels,
) -> RasterSurface {
    surface
        .borrow_mut()
        .canvas()
        .draw_rect(rect(x, y, w, h), &paint(channels));
    surface
}

pub(crate) fn replace_rect(
    surface: RasterSurface,
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    channels: Channels,
) -> RasterSurface {
    let mut fill = paint(channels);
    fill.set_blend_mode(BlendMode::Src);
    surface
        .borrow_mut()
        .canvas()
        .draw_rect(rect(x, y, w, h), &fill);
    surface
}

pub(crate) fn fill_ellipse(
    surface: RasterSurface,
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    channels: Channels,
) -> RasterSurface {
    let mut fill = paint(channels);
    fill.set_anti_alias(true);
    surface
        .borrow_mut()
        .canvas()
        .draw_oval(rect(x, y, w, h), &fill);
    surface
}

pub(crate) fn save_png(surface: RasterSurface, path: Rc<str>) -> bool {
    png_data(surface).is_some_and(|png| fs::write(path.as_ref(), png.as_bytes()).is_ok())
}

pub(crate) fn png_data(surface: RasterSurface) -> Option<skia_safe::Data> {
    let snapshot = surface.borrow_mut().try_snapshot()?;
    snapshot.encode_to_data(EncodedImageFormat::PNG)
}

pub(crate) fn dimensions(width: f64, height: f64) -> (i32, i32) {
    (dimension(width), dimension(height))
}

fn dimension(value: f64) -> i32 {
    assert!(
        value >= 1.0 && value <= f64::from(i32::MAX) && value.fract() == 0.0,
        "Jayess image dimensions must be positive integers"
    );
    value as i32
}

pub(crate) fn color((red, green, blue, alpha): Channels) -> Color {
    let channel = |value: f64| {
        assert!(
            (0.0..=255.0).contains(&value) && value.fract() == 0.0,
            "Jayess color channels must be integer bytes"
        );
        value as u8
    };
    assert!(
        (0.0..=1.0).contains(&alpha),
        "Jayess color alpha must be between 0 and 1"
    );
    Color::from_argb(
        (alpha * 255.0).round() as u8,
        channel(red),
        channel(green),
        channel(blue),
    )
}

fn paint(channels: Channels) -> Paint {
    let mut paint = Paint::default();
    paint.set_color(color(channels));
    paint
}

fn rect(x: f64, y: f64, w: f64, h: f64) -> Rect {
    assert!(
        [x, y, w, h]
            .into_iter()
            .all(|value| (value as f32).is_finite())
            && w >= 0.0
            && h >= 0.0,
        "Jayess drawing geometry must be finite with nonnegative dimensions"
    );
    Rect::from_xywh(x as f32, y as f32, w as f32, h as f32)
}
