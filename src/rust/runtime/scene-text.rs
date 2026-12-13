use crate::jayess_scene_flex::FLEX_ATTRIBUTES;
use crate::jayess_scene_geometry::{attrs, color, number};
use crate::jayess_scene_shape::{Geometry, Shape};
use crate::jayess_scene_size::{box_size, Size, BOX_ATTRIBUTES};
use crate::jayess_scene_style::Style;
use crate::jayess_scene_text_focus::Overlay;
use crate::jayess_scene_text_font::SceneFont;
use crate::jayess_scene_text_layout::TextLayout;
use crate::jayess_scene_text_options::TextOptions;
use crate::jayess_scene_text_presentation::Presentation;
use crate::jayess_scene_viewport::{Offset, Viewport, ATTRIBUTES as OVERFLOW_ATTRIBUTES};
use crate::jayess_xml_tree::Element;
use skia_safe::{Canvas, Color, Paint, Rect};
use std::rc::Rc;

#[derive(PartialEq)]
pub(crate) struct Text {
    pub(crate) content: Rc<str>,
    pub(crate) options: TextOptions,
    presentation: Option<Presentation>,
    font: SceneFont,
    padding: f32,
    horizontal: f32,
    vertical: f32,
    wrap: bool,
    color: Color,
}

pub(crate) const TEXT_ATTRIBUTES: &[&str] = &[
    "text",
    "font-color",
    "font-family",
    "font-size",
    "padding",
    "text-align-x",
    "text-align-y",
    "text-wrap",
    "text-input",
    "text-single-line",
    "text-password",
    "placeholder",
    "mouse-select",
    "text-select",
];

pub(crate) fn normalize(
    element: &Element,
    x: f32,
    y: f32,
    basis: Size,
    allocated: Option<Size>,
) -> Result<Shape, String> {
    let mut allowed = vec!["x", "y", "xy", "id", "visible", "position", "fill"];
    allowed.extend_from_slice(TEXT_ATTRIBUTES);
    allowed.extend_from_slice(OVERFLOW_ATTRIBUTES);
    allowed.extend_from_slice(BOX_ATTRIBUTES);
    allowed.extend_from_slice(FLEX_ATTRIBUTES);
    attrs(element, &allowed)?;
    let (w, h) = match allocated {
        Some(size) => size,
        None => box_size(element, basis, None)?,
    };
    let bounds = Rect::from_xywh(x, y, w, h);
    if !bounds.is_finite() {
        return Err("text box bounds must be finite".into());
    }
    Ok(Shape {
        bounds,
        geometry: Geometry::Text(parse_text(element, false)?),
        style: Style {
            fill: Color::TRANSPARENT,
            outline: Color::TRANSPARENT,
            thickness: 0.0,
            gradient: None,
        },
        shadow: None,
        label: None,
    })
}

pub(crate) fn label(element: &Element) -> Result<Option<Text>, String> {
    if ["text", "text-input", "mouse-select", "text-select", "placeholder"]
        .iter()
        .chain(OVERFLOW_ATTRIBUTES)
        .any(|name| element.attributes.contains_key(*name))
        || !element.text.trim().is_empty()
    {
        return parse_text(element, true).map(Some);
    }
    Ok(None)
}

fn parse_text(element: &Element, label: bool) -> Result<Text, String> {
    let size = number(element, "font-size", Some(16.0))?;
    let padding = number(element, "padding", Some(0.0))?;
    if size <= 0.0 || padding < 0.0 {
        return Err("text needs positive font size and nonnegative padding".into());
    }
    let family = element.attributes.get("font-family").map(String::as_str);
    let requested_size = element.attributes.contains_key("font-size").then_some(size);
    let wrap = match element.attributes.get("text-wrap").map(String::as_str) {
        None | Some("wrap") => true,
        Some("nowrap") => false,
        _ => return Err("'text-wrap' requires wrap or nowrap".into()),
    };
    let color = if label {
        color(element, "font-color", Color::WHITE)?
    } else if element.attributes.contains_key("font-color") {
        color(element, "font-color", Color::BLACK)?
    } else {
        color(element, "fill", Color::BLACK)?
    };
    let source = element
        .attributes
        .get("text")
        .map_or_else(|| element.text.trim(), String::as_str);
    let (options, content) = TextOptions::parse(element, source)?;
    let wrap = wrap && !options.single_line;
    let placeholder = element.attributes.get("placeholder").map_or("", String::as_str);
    let presentation = Presentation::new(&content, options.masked, placeholder);
    Ok(Text {
        options,
        content,
        presentation,
        font: SceneFont::select(family, requested_size),
        padding,
        horizontal: alignment(element, "text-align-x", ["left", "center", "right"], label)?,
        vertical: alignment(element, "text-align-y", ["top", "middle", "bottom"], label)?,
        wrap,
        color,
    })
}

fn alignment(element: &Element, key: &str, names: [&str; 3], label: bool) -> Result<f32, String> {
    let value = element
        .attributes
        .get(key)
        .map(String::as_str)
        .unwrap_or(names[usize::from(label)]);
    names
        .iter()
        .position(|name| *name == value)
        .map(|index| index as f32 / 2.0)
        .ok_or_else(|| format!("invalid '{key}' on <text>"))
}

impl Text {
    pub(crate) fn content_bounds(&self, bounds: Rect) -> Option<Rect> {
        let mut content = bounds;
        content.inset((self.padding, self.padding));
        (!content.is_empty()
            && (self.options.editable
                || self.options.selectable
                || self.options.selection.is_some()
                || self
                    .options
                    .overflow
                    .enabled()
                    .into_iter()
                    .any(|enabled| enabled)
                || (self.color.a() > 0 && (!self.content.is_empty() || self.presentation.is_some()))))
        .then_some(content)
    }

    pub(crate) fn view(&self, bounds: Rect) -> Option<(Viewport, TextLayout<'_>)> {
        Some(Viewport::measure(
            self.content_bounds(bounds)?,
            self.options.overflow,
            |visible| {
                let layout = TextLayout::new(
                    visible,
                    &self.font,
                    &self.content,
                    self.wrap,
                    self.horizontal,
                    self.vertical,
                    self.presentation.as_ref(),
                );
                let size = layout.size();
                (layout, size)
            },
        ))
    }

    pub(crate) fn overflow_ink(&self, bounds: Rect) -> Option<Rect> {
        self.options
            .overflow
            .visible()
            .into_iter()
            .any(|axis| axis)
            .then(|| {
                let (viewport, layout) = self.view(bounds)?;
                Some(viewport.clip(layout.ink()))
            })
            .flatten()
    }

    pub(crate) fn draw(
        &self,
        canvas: &Canvas,
        bounds: Rect,
        overlay: Option<&Overlay>,
        offset: Offset,
    ) {
        let Some((viewport, layout)) = self.view(bounds) else {
            return;
        };
        let offset = viewport.clamp(offset);
        let Some(clip) = canvas.local_clip_bounds() else {
            return;
        };
        let mut paint = Paint::default();
        paint.set_color(self.color).set_anti_alias(true);
        let saved = canvas.save();
        canvas.clip_rect(viewport.clip(clip), None, false);
        canvas.translate((-offset[0], -offset[1]));
        let mut highlight = Paint::default();
        for (selection, color) in [
            (
                self.options.selection.as_ref(),
                Color::from_argb(115, 65, 135, 230),
            ),
            (
                overlay.map(|view| &view.selection),
                Color::from_argb(155, 40, 178, 150),
            ),
        ] {
            if let Some(selection) = selection {
                highlight.set_color(color);
                for rect in layout.highlights(selection.clone()) {
                    canvas.draw_rect(rect, &highlight);
                }
            }
        }
        for (index, line) in layout.lines.iter().enumerate() {
            let origin = layout.origin(index);
            self.font
                .draw(canvas, &paint, line.text, origin.x, origin.y);
        }
        if let Some(caret) = overlay.and_then(|view| view.caret) {
            let mut rect = layout.caret_rect(caret);
            let visible_right = layout.viewport.right + offset[0];
            if rect.left <= visible_right
                && rect.right > visible_right
                && !viewport.overflow.visible()[0]
            {
                rect.offset((visible_right - rect.right, 0.0));
            }
            paint.set_anti_alias(false);
            canvas.draw_rect(rect, &paint);
        }
        canvas.restore_to_count(saved);
        crate::jayess_scene_bars::paint(canvas, &viewport, offset);
    }
}
