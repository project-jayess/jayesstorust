use crate::jayess_skia_image_transform::whole;
use crate::jayess_skia_raster::{color, RasterSurface};
use skia_safe::{Canvas, Paint, PaintStyle, Rect};

type Channels = (f64, f64, f64, f64);

pub(crate) fn draw_pixel(
    surface: RasterSurface,
    x: f64,
    y: f64,
    channels: Channels,
) -> RasterSurface {
    fill_rect(surface, x, y, 1.0, 1.0, channels)
}

pub(crate) fn clear(surface: RasterSurface, channels: Channels) -> RasterSurface {
    surface.borrow_mut().draw(|canvas| {
        canvas.clear(color(channels));
    });
    surface
}

pub(crate) fn fill(
    canvas: &Canvas,
    channels: Channels,
    antialias: bool,
    shape: impl FnOnce(&Canvas, &Paint),
) {
    let mut paint = Paint::default();
    paint.set_color(color(channels));
    paint.set_anti_alias(antialias);
    shape(canvas, &paint);
}

pub(crate) fn fill_rect(
    surface: RasterSurface,
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    channels: Channels,
) -> RasterSurface {
    surface.borrow_mut().draw(|canvas| {
        fill(canvas, channels, false, |canvas, paint| {
            canvas.draw_rect(
                Rect::from_xywh(x as f32, y as f32, w as f32, h as f32),
                paint,
            );
        })
    });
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
    surface.borrow_mut().draw(|canvas| {
        fill(canvas, channels, true, |canvas, paint| {
            canvas.draw_oval(
                Rect::from_xywh(x as f32, y as f32, w as f32, h as f32),
                paint,
            );
        })
    });
    surface
}

pub(crate) fn draw_image(
    target: RasterSurface,
    source: RasterSurface,
    x: f64,
    y: f64,
) -> RasterSurface {
    let point = (
        whole(x, "transparentBlit") as f32,
        whole(y, "transparentBlit") as f32,
    );
    let image = source.borrow_mut().image_snapshot();
    target.borrow_mut().draw(|canvas| {
        canvas.draw_image(&image, point, None);
    });
    target
}

pub(crate) fn stroke(
    surface: RasterSurface,
    channels: Channels,
    width: f64,
    draw: impl FnOnce(&Canvas, &Paint),
) -> RasterSurface {
    assert!(
        (1.0..=f64::from(i32::MAX)).contains(&width) && width.fract() == 0.0,
        "Jayess canvas stroke width must be a positive integer"
    );
    let mut paint = Paint::default();
    paint.set_style(PaintStyle::Stroke);
    paint.set_stroke_width(width as f32);
    paint.set_anti_alias(true);
    paint.set_color(color(channels));
    surface.borrow_mut().draw(|canvas| draw(canvas, &paint));
    surface
}

macro_rules! stroke_primitive {
    ($default:ident, $options:ident, $draw:expr) => {
        pub(crate) fn $default(
            surface: RasterSurface,
            x: f64,
            y: f64,
            a: f64,
            b: f64,
            channels: Channels,
        ) -> RasterSurface {
            $options(surface, x, y, a, b, channels, (1.0,))
        }

        pub(crate) fn $options(
            surface: RasterSurface,
            x: f64,
            y: f64,
            a: f64,
            b: f64,
            channels: Channels,
            (width,): (f64,),
        ) -> RasterSurface {
            let draw = $draw;
            stroke(surface, channels, width, |canvas, paint| {
                draw(canvas, paint, x as f32, y as f32, a as f32, b as f32);
            })
        }
    };
}

stroke_primitive!(
    draw_line,
    draw_line_with_options,
    |canvas: &Canvas, paint: &Paint, x, y, a, b| {
        canvas.draw_line((x, y), (a, b), paint);
    }
);
stroke_primitive!(
    draw_rect,
    draw_rect_with_options,
    |canvas: &Canvas, paint: &Paint, x, y, w, h| {
        canvas.draw_rect(Rect::from_xywh(x, y, w, h), paint);
    }
);
stroke_primitive!(
    draw_ellipse,
    draw_ellipse_with_options,
    |canvas: &Canvas, paint: &Paint, x, y, w, h| {
        canvas.draw_oval(Rect::from_xywh(x, y, w, h), paint);
    }
);
