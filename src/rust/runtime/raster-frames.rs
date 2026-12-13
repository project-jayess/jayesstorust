use crate::jayess_skia_raster::RasterSurface;
use std::time::Instant;

pub(crate) type FrameUpdate = fn(&RasterSurface, Instant);

#[derive(Default)]
pub(crate) struct RasterFrames {
    pending: Option<(Instant, FrameUpdate)>,
    revision: u64,
    updates: u64,
}

impl RasterFrames {
    pub(crate) fn schedule(&mut self, deadline: Option<Instant>, update: FrameUpdate) {
        self.pending = deadline.map(|time| (time, update));
    }

    pub(crate) fn dirty(&mut self) {
        self.revision = self.revision.wrapping_add(1);
    }

    pub(crate) fn deadline(&self) -> Option<Instant> {
        self.pending.map(|(time, _)| time)
    }

    pub(crate) fn updates(&self) -> u64 {
        self.updates
    }
}

pub(crate) fn update(surface: &RasterSurface, now: Instant) -> bool {
    let (revision, tick) = {
        let mut raster = surface.borrow_mut();
        if raster
            .frames
            .deadline()
            .is_none_or(|deadline| now < deadline)
        {
            return false;
        }
        let (_, tick) = raster
            .frames
            .pending
            .take()
            .expect("scheduled raster update");
        (raster.frames.revision, tick)
    };
    tick(surface, now);
    let mut raster = surface.borrow_mut();
    let changed = raster.frames.revision != revision;
    if changed {
        raster.frames.updates = raster.frames.updates.wrapping_add(1);
    }
    changed
}
