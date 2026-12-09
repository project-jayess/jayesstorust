use crate::jayess_gpu_device::{fail, integer};
use crate::jayess_skia_raster::RasterSurface;
use std::{
    cell::{Cell, RefCell},
    rc::Rc,
};

pub(crate) type SurfaceHandle = Rc<Surface>;

pub(crate) struct HostSurface {
    pub(crate) size: Box<dyn Fn() -> Option<(u32, u32)>>,
    pub(crate) present: Box<dyn Fn(RasterSurface) -> bool>,
}

enum Target {
    Offscreen((u32, u32)),
    Window(HostSurface),
}

pub(crate) struct Surface {
    target: Target,
    pub(crate) open: Cell<bool>,
}

impl Surface {
    pub(crate) fn window(host: HostSurface) -> SurfaceHandle {
        Rc::new(Self {
            target: Target::Window(host),
            open: Cell::new(false),
        })
    }

    pub(crate) fn window_backed(&self) -> bool {
        matches!(self.target, Target::Window(_))
    }

    pub(crate) fn size(&self) -> Option<(u32, u32)> {
        match &self.target {
            Target::Offscreen(size) => Some(*size),
            Target::Window(host) => (host.size)(),
        }
    }

    pub(crate) fn present(&self, image: RasterSurface) {
        if let Target::Window(host) = &self.target {
            if !(host.present)(image) {
                fail("endFrame", "window is closed");
            }
        }
    }
}

pub(crate) fn offscreen((width, height): (f64, f64)) -> SurfaceHandle {
    let operation = "createOffscreenSurface";
    let width = integer(operation, "width", width, 1, u64::from(u32::MAX)) as u32;
    let height = integer(operation, "height", height, 1, u64::from(u32::MAX)) as u32;
    Rc::new(Surface {
        target: Target::Offscreen((width, height)),
        open: Cell::new(false),
    })
}

pub(crate) fn capabilities(surface: SurfaceHandle) -> Rc<RefCell<(bool, f64, f64, Rc<str>)>> {
    let (width, height) = surface.size().unwrap_or_default();
    Rc::new(RefCell::new((
        surface.window_backed(),
        f64::from(width),
        f64::from(height),
        Rc::from("rgba8unorm"),
    )))
}
