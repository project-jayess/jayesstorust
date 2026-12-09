use crate::jayess_skia_raster::{create_canvas, dimensions, RasterSurface};
use std::rc::Rc;

pub(crate) fn create_automatic(width: f64, height: f64) -> RasterSurface {
    hardware_canvas(dimensions(width, height)).unwrap_or_else(|| create_canvas(width, height))
}

pub(crate) fn create_with_backend(width: f64, height: f64, backend: Rc<str>) -> RasterSurface {
    match backend.as_ref() {
        "auto" => create_automatic(width, height),
        "software" => create_canvas(width, height),
        "direct3d12" => hardware_canvas(dimensions(width, height))
            .unwrap_or_else(|| fail("gpu.createCanvas: Direct3D 12 is unavailable")),
        _ => fail("gpu.createCanvas: expected auto, software, or direct3d12"),
    }
}

#[cfg(windows)]
fn hardware_canvas(dimensions: (i32, i32)) -> Option<RasterSurface> {
    if std::env::var_os("JAYESS_DISABLE_GPU").is_some_and(|value| value == "1") {
        return None;
    }
    crate::jayess_skia_direct3d::create_canvas(dimensions)
}

#[cfg(not(windows))]
fn hardware_canvas(_: (i32, i32)) -> Option<RasterSurface> {
    None
}

fn fail(message: &str) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", message.to_owned())))
}
