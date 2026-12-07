use crate::jayess_skia_raster::RasterSurface;
use skia_safe::{AutoCanvasRestore, Canvas, Matrix, Rect};
use std::{cell::RefCell, rc::Rc};

struct ClipEntry {
    previous: Option<Rect>,
    parent: Option<Rc<ClipEntry>>,
}

#[derive(Clone, Default)]
pub(crate) struct DrawingState {
    matrix: Matrix,
    clip: Option<Rect>,
    clips: Option<Rc<ClipEntry>>,
}

#[derive(Default)]
pub(crate) struct CanvasState {
    current: DrawingState,
    saved: Vec<DrawingState>,
}

impl CanvasState {
    pub(crate) fn current(&self) -> DrawingState {
        self.current.clone()
    }
}

impl DrawingState {
    fn intersect_clip(&mut self, rect: Rect) {
        let (mut clip, _) = self.matrix.map_rect(rect);
        if let Some(previous) = self.clip {
            intersect(&mut clip, previous);
        }
        self.clip = Some(clip);
    }

    pub(crate) fn draw(self, canvas: &Canvas, paint: impl FnOnce(&Canvas)) {
        let _restore = AutoCanvasRestore::guard(canvas, true);
        if let Some(clip) = self.clip {
            canvas.clip_rect(clip, None, false);
        }
        canvas.concat(&self.matrix);
        paint(canvas);
    }
}

fn intersect(rect: &mut Rect, bounds: Rect) {
    if !rect.intersect(bounds) {
        *rect = Rect::default();
    }
}

pub(crate) fn save(surface: RasterSurface) -> RasterSurface {
    let mut raster = surface.borrow_mut();
    let current = raster.state.current();
    raster.state.saved.push(current);
    drop(raster);
    surface
}

pub(crate) fn restore(surface: RasterSurface) -> RasterSurface {
    let mut raster = surface.borrow_mut();
    if let Some(saved) = raster.state.saved.pop() {
        raster.state.current = saved;
    }
    drop(raster);
    surface
}

pub(crate) fn translate(surface: RasterSurface, x: f64, y: f64) -> RasterSurface {
    surface
        .borrow_mut()
        .state
        .current
        .matrix
        .pre_translate((x as f32, y as f32));
    surface
}

pub(crate) fn scale(surface: RasterSurface, x: f64, y: f64) -> RasterSurface {
    surface
        .borrow_mut()
        .state
        .current
        .matrix
        .pre_scale((x as f32, y as f32), None);
    surface
}

fn clip_bounds(x: f64, y: f64, width: f64, height: f64) -> Rect {
    Rect::from_xywh(
        x as f32,
        y as f32,
        width.max(0.0) as f32,
        height.max(0.0) as f32,
    )
}

pub(crate) fn clip_rect(surface: RasterSurface, x: f64, y: f64, w: f64, h: f64) -> RasterSurface {
    surface
        .borrow_mut()
        .state
        .current
        .intersect_clip(clip_bounds(x, y, w, h));
    surface
}

pub(crate) fn push_clip(surface: RasterSurface, x: f64, y: f64, w: f64, h: f64) -> RasterSurface {
    {
        let mut raster = surface.borrow_mut();
        let state = &mut raster.state.current;
        state.clips = Some(Rc::new(ClipEntry {
            previous: state.clip,
            parent: state.clips.take(),
        }));
        state.intersect_clip(clip_bounds(x, y, w, h));
    }
    surface
}

pub(crate) fn pop_clip(surface: RasterSurface) -> RasterSurface {
    {
        let mut raster = surface.borrow_mut();
        let state = &mut raster.state.current;
        let Some(entry) = state.clips.take() else {
            std::panic::resume_unwind(Box::new((
                "jayess:throw",
                "canvas.popClip: no pushed clip".to_owned(),
            )));
        };
        state.clip = entry.previous;
        state.clips = entry.parent.clone();
    }
    surface
}

pub(crate) fn current_clip(surface: RasterSurface) -> Rc<RefCell<(f64, f64, f64, f64)>> {
    let raster = surface.borrow();
    let bounds = Rect::from_wh(raster.width() as f32, raster.height() as f32);
    let mut clip = raster.state.current.clip.unwrap_or(bounds);
    intersect(&mut clip, bounds);
    Rc::new(RefCell::new((
        clip.left.into(),
        clip.top.into(),
        clip.width().into(),
        clip.height().into(),
    )))
}
