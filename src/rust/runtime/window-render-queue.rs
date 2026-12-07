use crate::jayess_skia_raster::RasterSurface;
use skia_safe::Image;

#[derive(Default)]
pub(crate) struct RenderQueue {
    pending: Option<RasterSurface>,
    frame: Option<Image>,
}

impl RenderQueue {
    pub(crate) fn schedule(&mut self, surface: RasterSurface) {
        self.pending = Some(surface);
    }

    pub(crate) fn present(&mut self, surface: RasterSurface) {
        self.pending = None;
        self.frame = Some(surface.borrow_mut().image_snapshot());
    }

    pub(crate) fn frame(&mut self) -> Option<&Image> {
        if let Some(surface) = self.pending.take() {
            self.present(surface);
        }
        self.frame.as_ref()
    }
}
