use crate::jayess_scene_interaction::{Event, Listener};
use crate::jayess_skia_raster::RasterSurface;
use std::{collections::BTreeMap, rc::Rc};

#[derive(Clone)]
pub(crate) struct Binding {
    id: Rc<str>,
    property: &'static str,
    callback: Listener,
}

impl Binding {
    pub(crate) fn new(id: Rc<str>, property: &'static str, callback: Listener) -> Self {
        Self {
            id,
            property,
            callback,
        }
    }

    pub(crate) fn dispatch(&self, kind: &str, id: &str, event: &Event, surface: &RasterSurface) {
        let matches = match self.property {
            "onClick" => kind == "click",
            "onHover" => matches!(kind, "mouseover" | "mouseout"),
            "onChange" => matches!(kind, "textinput" | "change"),
            "onFocus" => kind == "focus",
            "onBlur" => kind == "blur",
            "onPress" => kind == "statechange",
            "onSubmit" => kind == "submit",
            "onClipboard" => matches!(kind, "copy" | "cut" | "paste"),
            "onFrame" => kind == "frame",
            "onDrag" => kind == "drag",
            "onKeyDown" => kind == "keydown",
            _ => false,
        };
        if matches && self.id.as_ref() == id {
            (self.callback)(event.clone(), surface.clone());
        }
    }

    pub(crate) fn frame_target(&self) -> Option<&Rc<str>> {
        (self.property == "onFrame").then_some(&self.id)
    }

    pub(crate) fn has(&self, id: &str, property: &str) -> bool {
        self.id.as_ref() == id && self.property == property
    }
}

pub(crate) struct Markup {
    pub(crate) xml: Rc<str>,
    pub(crate) bindings: Rc<Vec<Binding>>,
}

impl Markup {
    pub(crate) fn new(xml: Rc<str>, bindings: Vec<Binding>) -> Rc<Self> {
        Rc::new(Self {
            xml,
            bindings: Rc::new(bindings),
        })
    }

    pub(crate) fn plain(xml: Rc<str>) -> Rc<Self> {
        Self::new(xml, Vec::new())
    }
}

pub(crate) fn validate(bindings: &[Binding], ids: &BTreeMap<String, usize>) -> Result<(), String> {
    for binding in bindings {
        if binding.id.is_empty() || !ids.contains_key(binding.id.as_ref()) {
            return Err(format!(
                "Scene handler target '{}' requires one element with a nonempty id",
                binding.id
            ));
        }
    }
    Ok(())
}
