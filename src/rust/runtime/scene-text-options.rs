use crate::jayess_scene_geometry::flag;
use crate::jayess_scene_text_lines::normalize_newlines;
use crate::jayess_scene_viewport::Overflow;
use crate::jayess_xml_tree::Element;
use std::{ops::Range, rc::Rc};
use unicode_segmentation::UnicodeSegmentation;

#[derive(PartialEq)]
pub(crate) struct TextOptions {
    pub(crate) editable: bool,
    pub(crate) selectable: bool,
    pub(crate) single_line: bool,
    pub(crate) masked: bool,
    pub(crate) selection: Option<Range<usize>>,
    pub(crate) overflow: Overflow,
}

impl TextOptions {
    pub(crate) fn parse(element: &Element, value: &str) -> Result<(Self, Rc<str>), String> {
        let enabled = !flag(element, "disabled", false)?;
        let editable = flag(element, "text-input", false)? && enabled;
        let selectable = flag(element, "mouse-select", editable)? && enabled;
        let masked = flag(element, "text-password", false)?;
        let single_line = flag(element, "text-single-line", false)? || masked;
        let content = normalize_value(value, single_line);
        let selection = match element.attributes.get("text-select").map(String::as_str) {
            None | Some("none") => None,
            Some(value) => Some(selection(value, &content)?),
        };
        if (editable || selectable) && element.attributes.get("id").is_none_or(String::is_empty) {
            return Err("interactive text requires an element id".into());
        }
        let overflow = Overflow::parse(element, false)?;
        Ok((Self {
            editable,
            selectable,
            single_line,
            masked,
            selection,
            overflow,
        }, Rc::from(content)))
    }
}

pub(crate) fn normalize_value(value: &str, single_line: bool) -> String {
    let mut text = normalize_newlines(value);
    if single_line {
        text.retain(|character| character != '\n');
    }
    text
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
