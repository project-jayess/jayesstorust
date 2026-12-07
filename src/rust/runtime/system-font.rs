use crate::jayess_bitmap_font::{FontFace, FontHandle, TextFont};
use crate::jayess_font_registry::{bundled_font, register};
use crate::jayess_vector_font::{from_typeface, pixel_size};
use skia_safe::{FontMgr, FontStyle, Typeface};
use std::rc::Rc;

type Options = (bool, f64, Rc<str>);

fn defaults() -> Options {
    (false, 16.0, "".into())
}

thread_local! {
    static FONT_MANAGER: FontMgr = FontMgr::new();
}

pub(crate) fn discover(family: &str) -> Option<Typeface> {
    if family.contains('\0') {
        return None;
    }
    FONT_MANAGER.with(|manager| {
        if family.is_empty() {
            manager.legacy_make_typeface(None, FontStyle::normal())
        } else {
            manager.match_family_style(family, FontStyle::normal())
        }
    })
}

fn select(name: Rc<str>, (disabled, size, family): Options, operation: &str) -> FontHandle {
    if name.is_empty() {
        fail(operation, "expected a nonempty font name");
    }
    let size = pixel_size(size).unwrap_or_else(|error| fail(operation, error));
    if !disabled {
        if let Some(typeface) = discover(&family) {
            return from_typeface(name, typeface, size);
        }
    }
    Rc::new(TextFont {
        name,
        ..(*bundled_font()).clone()
    })
}

fn fail(operation: &str, message: &str) -> ! {
    std::panic::resume_unwind(Box::new((
        "jayess:throw",
        format!("font.{operation}: {message}"),
    )))
}

pub(crate) fn system_default() -> FontHandle {
    system_with_options(defaults())
}

pub(crate) fn system_with_options(options: Options) -> FontHandle {
    select("system-default".into(), options, "systemDefaultFont")
}

pub(crate) fn register_default(name: Rc<str>) -> FontHandle {
    register_with_options(name, defaults())
}

pub(crate) fn register_with_options(name: Rc<str>, options: Options) -> FontHandle {
    let font = select(name, options, "registerSystemDefaultFont");
    register(font.clone());
    font
}

pub(crate) fn is_vector(font: FontHandle) -> bool {
    matches!(font.face, FontFace::Vector(_))
}
