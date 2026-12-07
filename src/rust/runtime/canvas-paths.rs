use crate::jayess_canvas_drawing::{fill, stroke};
use crate::jayess_skia_raster::RasterSurface;
use skia_safe::{Path, PathBuilder};

type Points = Vec<(f64, f64)>;
type Channels = (f64, f64, f64, f64);

#[derive(Clone, Copy)]
enum Shape {
    Polyline,
    Polygon,
    Triangle,
}

fn fail(message: &str) -> ! {
    std::panic::resume_unwind(Box::new((
        "jayess:throw",
        format!("canvas path: {message}"),
    )))
}

fn path(points: Points, shape: Shape) -> Path {
    match shape {
        Shape::Polyline if points.len() < 2 => fail("a polyline requires at least two points"),
        Shape::Polygon if points.len() < 3 => fail("a polygon requires at least three points"),
        Shape::Triangle if points.len() != 3 => fail("a triangle requires exactly three points"),
        _ => {}
    }

    let mut builder = PathBuilder::new();
    for (index, (x, y)) in points.into_iter().enumerate() {
        let point = (x as f32, y as f32);
        if !point.0.is_finite() || !point.1.is_finite() {
            fail("coordinates must be finite");
        }
        if index == 0 {
            builder.move_to(point);
        } else {
            builder.line_to(point);
        }
    }
    if !matches!(shape, Shape::Polyline) {
        builder.close();
    }
    builder.detach()
}

fn fill_shape(
    surface: RasterSurface,
    points: Points,
    color: Channels,
    shape: Shape,
) -> RasterSurface {
    let path = path(points, shape);
    surface.borrow_mut().draw(|canvas| {
        fill(canvas, color, true, |canvas, paint| {
            canvas.draw_path(&path, paint);
        });
    });
    surface
}

pub(crate) fn fill_polygon(
    surface: RasterSurface,
    points: Points,
    color: Channels,
) -> RasterSurface {
    fill_shape(surface, points, color, Shape::Polygon)
}

pub(crate) fn fill_triangle(
    surface: RasterSurface,
    points: Points,
    color: Channels,
) -> RasterSurface {
    fill_shape(surface, points, color, Shape::Triangle)
}

macro_rules! outline {
    ($default:ident, $options:ident, $shape:ident) => {
        pub(crate) fn $default(
            surface: RasterSurface,
            points: Points,
            color: Channels,
        ) -> RasterSurface {
            $options(surface, points, color, (1.0,))
        }

        pub(crate) fn $options(
            surface: RasterSurface,
            points: Points,
            color: Channels,
            (width,): (f64,),
        ) -> RasterSurface {
            let path = path(points, Shape::$shape);
            stroke(surface, color, width, |canvas, paint| {
                canvas.draw_path(&path, paint);
            })
        }
    };
}

outline!(draw_polyline, draw_polyline_with_options, Polyline);
outline!(draw_polygon, draw_polygon_with_options, Polygon);
outline!(draw_triangle, draw_triangle_with_options, Triangle);
