use crate::jayess_scene_geometry::flag;
use crate::jayess_scene_viewport::Overflow;
use crate::jayess_xml_tree::Element;
use std::ops::Range;
use unicode_segmentation::UnicodeSegmentation;

#[derive(PartialEq)]
pub(crate) struct TextOptions {
    pub(crate) editable: bool,
    pub(crate) selectable: bool,
    pub(crate) selection: Option<Range<usize>>,
    pub(crate) overflow: Overflow,
}

impl TextOptions {
    pub(crate) fn parse(element: &Element, content: &str) -> Result<Self, String> {
        let editable = flag(element, "text-input", false)?;
        let selectable = flag(element, "mouse-select", editable)?;
        let selection = match element.attributes.get("text-select").map(String::as_str) {
            None | Some("none") => None,
            Some(value) => Some(selection(value, content)?),
        };
        if (editable || selectable) && element.attributes.get("id").is_none_or(String::is_empty) {
            return Err("interactive text requires an element id".into());
        }
        let overflow = Overflow::parse(element, false)?;
        Ok(Self {
            editable,
            selectable,
            selection,
            overflow,
        })
    }
}

fn selection(value: &str, content: &str) -> Result<Range<usize>, String> {
    let error = "'text-select' requires none or two increasing nonnegative indices";
    let mut indices = value.split_whitespace();
    let start: usize = indices
        .next()
        .and_then(|value| value.parse().ok())
        .ok_or(error)?;
    let end: usize = indices
        .next()
        .and_then(|value| value.parse().ok())
        .ok_or(error)?;
    if start > end || indices.next().is_some() {
        return Err(error.into());
    }
    let mut graphemes = content.grapheme_indices(true).map(|(index, _)| index);
    let left = graphemes.nth(start).unwrap_or(content.len());
    let right = if left == content.len() || start == end {
        left
    } else {
        graphemes.nth(end - start - 1).unwrap_or(content.len())
    };
    Ok(left..right)
}
