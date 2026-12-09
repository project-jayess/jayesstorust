use crate::jayess_scene_pointer::Pointer;
use crate::jayess_scene_render_stats::Stats;
use crate::jayess_scene_scroll_state::ScrollState;
use crate::jayess_scene_text_focus::{Focus, Overlay};
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::AttachedScene;
use std::{
    cell::{Cell, RefCell},
    rc::Rc,
};

type Fields = (
    Rc<str>,
    Rc<str>,
    Option<f64>,
    Option<f64>,
    Option<Rc<str>>,
    bool,
);
pub(crate) type Event = Rc<RefCell<Fields>>;
type Listener = Rc<dyn Fn(Event, RasterSurface)>;

#[derive(Default)]
pub(crate) struct Interaction {
    pub(crate) pointer: RefCell<Pointer>,
    pub(crate) focus: RefCell<Option<Focus>>,
    pub(crate) scroll: RefCell<ScrollState>,
    pub(crate) stats: Stats,
    listeners: RefCell<Vec<(Rc<str>, Listener)>>,
    dispatching: Cell<bool>,
}

impl Interaction {
    pub(crate) fn overlay(&self) -> Option<Overlay> {
        self.focus.borrow().as_ref().map(Focus::overlay)
    }

    pub(crate) fn emit(&self, surface: &RasterSurface, events: &[Event]) {
        let _dispatch = Dispatch(&self.dispatching);
        self.dispatching.set(true);
        let listeners = self.listeners.borrow().clone();
        for event in events {
            let name = event.borrow().0.clone();
            for (registered, listener) in &listeners {
                if *registered == name {
                    listener(event.clone(), surface.clone());
                }
            }
        }
    }

    pub(crate) fn dispatching(&self) -> bool {
        self.dispatching.get()
    }
}

struct Dispatch<'a>(&'a Cell<bool>);

impl Drop for Dispatch<'_> {
    fn drop(&mut self) {
        self.0.set(false);
    }
}

pub(crate) fn add_listener(surface: RasterSurface, name: Rc<str>, callback: Listener) -> Listener {
    let attached = surface
        .borrow()
        .attachment::<AttachedScene>()
        .unwrap_or_else(|| {
            std::panic::resume_unwind(Box::new((
                "jayess:throw",
                "canvas.addEventListener: surface has no attached scene".to_owned(),
            )))
        });
    attached
        .interaction
        .listeners
        .borrow_mut()
        .push((name, callback.clone()));
    callback
}

pub(crate) fn remove_listener(surface: RasterSurface, name: Rc<str>, callback: Listener) -> f64 {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return 0.0;
    };
    let mut listeners = attached.interaction.listeners.borrow_mut();
    let before = listeners.len();
    listeners.retain(|(event, registered)| *event != name || !Rc::ptr_eq(registered, &callback));
    (before - listeners.len()) as f64
}

pub(crate) fn event(
    kind: &str,
    id: Rc<str>,
    (x, y): (Option<f64>, Option<f64>),
    button: Option<Rc<str>>,
    pressed: bool,
) -> Event {
    Rc::new(RefCell::new((Rc::from(kind), id, x, y, button, pressed)))
}
