use crate::jayess_bitmap_font::{create, FontHandle};
use crate::jayess_font_default_glyphs::GLYPHS;
use std::{cell::RefCell, collections::BTreeMap, rc::Rc};

struct Registry {
    active: Rc<str>,
    bundled: FontHandle,
    fonts: BTreeMap<Rc<str>, FontHandle>,
}

thread_local! {
    static REGISTRY: RefCell<Registry> = RefCell::new(Registry::new());
}

impl Registry {
    fn new() -> Self {
        let active = Rc::<str>::from("jayess-default-5x7");
        let glyphs = GLYPHS.iter().map(|(key, rows)| {
            (
                *key,
                rows.iter()
                    .map(|row| Rc::<str>::from(format!("{row:05b}")))
                    .collect::<Vec<_>>(),
            )
        });
        let lowercase: Vec<_> = ('a'..='z').map(|ch| ch.to_string()).collect();
        let aliases = lowercase
            .iter()
            .zip(GLYPHS.iter().take(26))
            .map(|(key, (_, rows))| {
                (
                    key.as_str(),
                    rows.iter()
                        .map(|row| Rc::<str>::from(format!("{row:05b}")))
                        .collect(),
                )
            });
        let font = create(
            active.clone(),
            glyphs.chain(aliases).collect(),
            (5.0, 7.0, 6.0, 6.0, 8.0),
        );
        Self {
            fonts: BTreeMap::from([(active.clone(), font.clone())]),
            bundled: font,
            active,
        }
    }

    fn get(&self, name: &str) -> FontHandle {
        self.fonts
            .get(name)
            .unwrap_or_else(|| &self.fonts[&self.active])
            .clone()
    }
}

pub(crate) fn bundled_font() -> FontHandle {
    REGISTRY.with(|state| state.borrow().bundled.clone())
}

pub(crate) fn default_font() -> FontHandle {
    REGISTRY.with(|state| {
        let state = state.borrow();
        state.get(&state.active)
    })
}

pub(crate) fn get(name: Rc<str>) -> FontHandle {
    REGISTRY.with(|state| state.borrow().get(&name))
}

pub(crate) fn lookup(name: &str) -> Option<FontHandle> {
    REGISTRY.with(|state| state.borrow().fonts.get(name).cloned())
}

pub(crate) fn register(font: FontHandle) {
    REGISTRY.with(|state| state.borrow_mut().fonts.insert(font.name.clone(), font));
}

pub(crate) fn set_default(name: Rc<str>) {
    REGISTRY.with(|state| {
        let mut state = state.borrow_mut();
        if !state.fonts.contains_key(&name) {
            std::panic::resume_unwind(Box::new((
                "jayess:throw",
                format!("font.setDefaultFont: unknown font '{name}'"),
            )));
        }
        state.active = name;
    });
}
