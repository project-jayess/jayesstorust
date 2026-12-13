use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_views::{GroupBox, Placement};
use crate::jayess_xml_tree::Element;
use skia_safe::Rect;
use std::collections::BTreeMap;

#[derive(Clone, Copy, PartialEq)]
pub(crate) struct Anchor {
    target: usize,
    bounds: Option<Rect>,
}

pub(crate) fn resolve(
    tree: &[Element],
    shapes: &[Vec<Shape>],
    groups: &[Option<GroupBox>],
) -> Result<Vec<Option<Anchor>>, String> {
    if !tree
        .iter()
        .any(|element| element.attributes.contains_key("anchor"))
    {
        return Ok(Vec::new());
    }
    let mut ids = BTreeMap::<&str, usize>::new();
    tree.iter()
        .skip(1)
        .enumerate()
        .map(|(slot, element)| {
            let anchor = if let Some(id) = element.attributes.get("anchor") {
                if element.name != "group"
                    || element.attributes.get("position").map(String::as_str) != Some("fixed")
                {
                    return Err("only fixed groups can have an anchor".into());
                }
                let target = *ids
                    .get(id.as_str())
                    .ok_or_else(|| format!("anchor '{id}' must name an earlier element"))?;
                let bounds = groups[target]
                    .as_ref()
                    .map(|group| group.bounds)
                    .or_else(|| {
                        shapes[target]
                            .iter()
                            .map(|shape| shape.bounds)
                            .reduce(Rect::join2)
                    });
                groups[slot].as_ref().map(|_| Anchor { target, bounds })
            } else {
                None
            };
            if let Some(id) = element.attributes.get("id") {
                ids.insert(id, slot);
            }
            Ok(anchor)
        })
        .collect()
}

impl Anchor {
    pub(crate) fn place(self, bounds: Rect, root: Placement, placed: &[Placement]) -> Placement {
        let owner = placed[self.target];
        let Some(mut target) = self.bounds else {
            return Placement {
                clip: Rect::default(),
                ..root
            };
        };
        target.offset((owner.shift[0], owner.shift[1]));
        if !owner.clip.intersects(target) {
            return Placement {
                clip: Rect::default(),
                ..root
            };
        }
        let clip = root.clip;
        let below = clip.bottom - target.bottom;
        let above = target.top - clip.top;
        let top = if below < bounds.height() && above > below {
            target.top - bounds.height()
        } else {
            target.bottom
        };
        let x = target
            .left
            .clamp(clip.left, (clip.right - bounds.width()).max(clip.left));
        let y = top.clamp(clip.top, (clip.bottom - bounds.height()).max(clip.top));
        Placement {
            shift: [x - bounds.left, y - bounds.top],
            ..root
        }
    }
}
