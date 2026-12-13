use crate::jayess_raster_frames as raster_frames;
use crate::jayess_scene_interaction::event;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::AttachedScene;
use std::{
    collections::BTreeMap,
    rc::Rc,
    time::{Duration, Instant},
};

#[derive(Default)]
pub(crate) struct Frames(BTreeMap<Rc<str>, Instant>);

pub(crate) fn mount(surface: &RasterSurface) {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return;
    };
    let now = Instant::now();
    attached.interaction.frames.borrow_mut().0 = attached
        .model
        .bindings
        .iter()
        .filter_map(|binding| binding.frame_target().map(|id| (id.clone(), now)))
        .collect();
    schedule(surface);
}

pub(crate) fn request(surface: RasterSurface, id: Rc<str>, delay: f64) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return false;
    };
    if !attached
        .model
        .bindings
        .iter()
        .any(|binding| binding.frame_target() == Some(&id))
    {
        return false;
    }
    let Some(deadline) = Duration::try_from_secs_f64(delay / 1000.0)
        .ok()
        .and_then(|delay| Instant::now().checked_add(delay))
    else {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            "canvas.requestSceneFrame requires a finite nonnegative delay".to_owned(),
        )));
    };
    attached
        .interaction
        .frames
        .borrow_mut()
        .0
        .insert(id, deadline);
    schedule(&surface);
    true
}

pub(crate) fn tick(surface: RasterSurface) -> bool {
    raster_frames::update(&surface, Instant::now())
}

fn schedule(surface: &RasterSurface) {
    let attached = surface.borrow().attachment::<AttachedScene>();
    let deadline = attached.and_then(|attached| {
        attached
            .interaction
            .frames
            .borrow()
            .0
            .values()
            .copied()
            .min()
    });
    surface.borrow_mut().frames.schedule(deadline, dispatch);
}

fn dispatch(surface: &RasterSurface, now: Instant) {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return;
    };
    let interaction = &attached.interaction;
    if !interaction.dispatching() {
        let mut events = Vec::new();
        interaction.frames.borrow_mut().0.retain(|id, deadline| {
            if *deadline > now {
                return true;
            }
            events.push(event("frame", id.clone(), (None, None), None, false));
            false
        });
        if !events.is_empty() {
            interaction.emit(surface, &events, &attached.model.bindings);
        }
    }
    schedule(surface);
}
