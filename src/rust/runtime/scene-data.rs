use crate::jayess_scene_bindings::{self as bindings, Binding};
use crate::jayess_scene_image::Images;
use crate::jayess_scene_model::{normalize, SceneFrame};
use crate::jayess_scene_scroll_state::PaneKey;
use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_text_focus::Target;
use crate::jayess_scene_viewport::Viewport;
use crate::jayess_scene_views::SceneViews;
use crate::jayess_xml_tree::Element;
use std::{collections::BTreeMap, rc::Rc};

pub(crate) struct Scene {
    pub(crate) elements: Vec<Element>,
    pub(crate) ids: BTreeMap<String, usize>,
    pub(crate) frame: SceneFrame,
    pub(crate) images: Rc<Images>,
    pub(crate) elapsed: u64,
    pub(crate) bindings: Rc<Vec<Binding>>,
}

impl Scene {
    pub(crate) fn prepare(
        elements: Vec<Element>,
        mut images: Rc<Images>,
        elapsed: u64,
        bindings: Rc<Vec<Binding>>,
    ) -> Result<Rc<Self>, String> {
        let frame = normalize(&elements, &mut images, elapsed)?;
        let ids: BTreeMap<String, usize> = elements
            .iter()
            .enumerate()
            .filter_map(|(index, element)| {
                element.attributes.get("id").map(|id| (id.clone(), index))
            })
            .collect();
        for owner in elements
            .iter()
            .filter_map(|element| element.attributes.get("focus-owner"))
        {
            if !ids.contains_key(owner.as_str()) {
                return Err(format!("focus owner '{owner}' requires an element id"));
            }
        }
        bindings::validate(&bindings, &ids)?;
        Ok(Rc::new(Self {
            elements,
            ids,
            frame,
            images,
            elapsed,
            bindings,
        }))
    }

    pub(crate) fn views(&self) -> &SceneViews {
        &self.frame.views
    }

    pub(crate) fn slot(&self, id: &str) -> Option<(usize, &[Shape])> {
        let slot = self.ids.get(id)?.checked_sub(1)?;
        Some((slot, self.frame.shapes.get(slot)?))
    }

    pub(crate) fn shape(&self, target: Target) -> Option<&Shape> {
        self.frame.shapes.get(target.slot)?.get(target.copy)
    }

    pub(crate) fn shapes(&self, slot: usize) -> &[Shape] {
        &self.frame.shapes[slot]
    }

    pub(crate) fn viewport(&self, key: PaneKey) -> Option<Viewport> {
        match key {
            PaneKey::Group(slot) => Some(self.views().group(slot)?.viewport),
            PaneKey::Text(target) => {
                let shape = self.shape(target)?;
                Some(shape.text()?.view(shape.bounds)?.0)
            }
        }
    }

    pub(crate) fn element(&self, id: &str) -> Option<&Element> {
        self.ids.get(id).map(|&index| &self.elements[index])
    }

    pub(crate) fn focus_owner(&self, id: &str) -> Option<&str> {
        self.element(id)?.attributes.get("focus-owner").map(String::as_str)
    }

    pub(crate) fn accepts_activation(&self, id: &str) -> bool {
        self.element(id).is_some_and(|element| {
            element.attributes.get("disabled").map(String::as_str) != Some("true")
        })
    }

    pub(crate) fn paint_order(
        &self,
    ) -> impl DoubleEndedIterator<Item = (&Element, &[Shape])> + ExactSizeIterator {
        // Normalization reserves one shape slot for each non-root element.
        self.elements
            .iter()
            .skip(1)
            .zip(self.frame.shapes.iter().map(Vec::as_slice))
    }

    pub(crate) fn id(&self, slot: usize) -> Option<&str> {
        self.elements
            .get(slot + 1)?
            .attributes
            .get("id")
            .map(String::as_str)
    }
}
