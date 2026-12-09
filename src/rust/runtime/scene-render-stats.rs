use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::AttachedScene;
use std::{
    cell::{Cell, RefCell},
    rc::Rc,
};

#[derive(Default)]
pub(crate) struct Stats {
    full: Cell<u64>,
    dirty: Cell<u64>,
    copies: Cell<u64>,
}

impl Stats {
    pub(crate) fn paint(&self, clipped: bool) {
        let count = if clipped { &self.dirty } else { &self.full };
        count.set(count.get().saturating_add(1));
    }

    pub(crate) fn copied(&self) {
        self.copies.set(self.copies.get().saturating_add(1));
    }
}

pub(crate) fn read(surface: RasterSurface) -> Rc<RefCell<(f64, f64, f64)>> {
    let values =
        surface
            .borrow()
            .attachment::<AttachedScene>()
            .map_or((0.0, 0.0, 0.0), |attached| {
                let stats = &attached.interaction.stats;
                (
                    stats.full.get() as f64,
                    stats.dirty.get() as f64,
                    stats.copies.get() as f64,
                )
            });
    Rc::new(RefCell::new(values))
}
