use crate::jayess_canvas_drawing::{fill, stroke};
use crate::jayess_skia_raster::RasterSurface;
use skia_safe::{Path, PathBuilder, RRect, Rect};

type Channels = (f64, f64, f64, f64);

fn coordinate(value: f64) -> f32 {
    let converted = value as f32;
    if !converted.is_finite() {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            "canvas curve: coordinates must be finite".to_owned(),
        )));
    }
    converted
}

fn quadratic(x: f32, y: f32, cx: f32, cy: f32, end_x: f32, end_y: f32) -> Path {
    PathBuilder::new()
        .move_to((x, y))
        .quad_to((cx, cy), (end_x, end_y))
        .detach()
}

fn cubic(x: f32, y: f32, ax: f32, ay: f32, bx: f32, by: f32, end_x: f32, end_y: f32) -> Path {
    PathBuilder::new()
        .move_to((x, y))
        .cubic_to((ax, ay), (bx, by), (end_x, end_y))
        .detach()
}

fn capsule(x: f32, y: f32, width: f32, height: f32) -> Path {
    if width < 0.0 || height < 0.0 {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            "canvas capsule: dimensions must be nonnegative".to_owned(),
        )));
    }
    let radius = width.min(height) / 2.0;
    let rounded = RRect::new_rect_xy(Rect::from_xywh(x, y, width, height), radius, radius);
    PathBuilder::new().add_rrect(rounded, None, None).detach()
}

macro_rules! curve {
    ($default:ident, $options:ident, $path:ident, $($arg:ident),+) => {
        pub(crate) fn $default(surface: RasterSurface, $($arg: f64,)+ color: Channels) -> RasterSurface {
            $options(surface, $($arg,)+ color, (1.0,))
        }

        pub(crate) fn $options(
            surface: RasterSurface, $($arg: f64,)+ color: Channels, (width,): (f64,),
        ) -> RasterSurface {
            let path = $path($(coordinate($arg)),+);
            stroke(surface, color, width, |canvas, paint| { canvas.draw_path(&path, paint); })
        }
    };
}

curve!(
    quadratic_curve,
    quadratic_curve_with_options,
    quadratic,
    x,
    y,
    cx,
    cy,
    end_x,
    end_y
);
curve!(
    bezier_curve,
    bezier_curve_with_options,
    cubic,
    x,
    y,
    ax,
    ay,
    bx,
    by,
    end_x,
    end_y
);
curve!(
    draw_capsule,
    draw_capsule_with_options,
    capsule,
    x,
    y,
    width_arg,
    height
);

pub(crate) fn fill_capsule(
    surface: RasterSurface,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    color: Channels,
) -> RasterSurface {
    let path = capsule(
        coordinate(x),
        coordinate(y),
        coordinate(width),
        coordinate(height),
    );
    surface.borrow_mut().draw(|canvas| {
        fill(canvas, color, true, |canvas, paint| {
            canvas.draw_path(&path, paint);
        });
    });
    surface
}
