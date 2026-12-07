use crate::jayess_scene_style::Style;
use crate::jayess_scene_text::Text;
use skia_safe::{Canvas, Paint, PaintJoin, PaintStyle, Path, RRect, Rect};
use std::rc::Rc;

#[derive(PartialEq)]
pub(crate) struct Shape {
    pub(crate) bounds: Rect,
    pub(crate) geometry: Geometry,
    pub(crate) style: Style,
    pub(crate) shadow: Option<Shadow>,
    pub(crate) label: Option<Rc<Text>>,
}

#[derive(PartialEq)]
pub(crate) enum Geometry {
    Rectangle,
    Rounded(RRect),
    Ellipse,
    Capsule,
    Path(Path),
    Text(Text),
    Image(SceneImage),
}

impl Shape {
    pub(crate) fn requires_unclipped_paint(&self) -> bool {
        matches!(
            self.geometry,
            Geometry::Path(_) | Geometry::Rounded(_) | Geometry::Text(_) | Geometry::Image(_)
        ) || self.has_outline()
            || self.label.is_some()
    }

    fn has_outline(&self) -> bool {
        self.style.outline.a() > 0 && self.style.thickness > 0.0
    }

    pub(crate) fn ink_bounds(&self) -> Rect {
        let mut bounds = self.bounds;
        if self.has_outline() {
            let radius = self.style.thickness / 2.0;
            bounds.outset((radius, radius));
        }
        bounds
    }

    pub(crate) fn draw(&self, canvas: &Canvas, paint: &mut Paint) {
        match &self.geometry {
            Geometry::Text(text) => return text.draw(canvas, self.bounds),
            Geometry::Image(image) => return image.draw(canvas, self.bounds),
            _ => {}
        }
        let draw = |paint: &Paint| match &self.geometry {
            Geometry::Rectangle => canvas.draw_rect(self.bounds, paint),
            Geometry::Rounded(rect) => canvas.draw_rrect(rect, paint),
            Geometry::Ellipse => canvas.draw_oval(self.bounds, paint),
            Geometry::Capsule => {
                let radius = self.bounds.width().min(self.bounds.height()) / 2.0;
                canvas.draw_round_rect(self.bounds, radius, radius, paint)
            }
            Geometry::Path(path) => canvas.draw_path(path, paint),
            Geometry::Text(_) | Geometry::Image(_) => unreachable!(),
        };
        if let Some(shadow) = self.shadow {
            shadow.draw(canvas, paint.is_anti_alias(), |paint| {
                draw(paint);
            });
        }
        if self.style.fill.a() > 0 {
            paint.set_style(PaintStyle::Fill).set_color(self.style.fill);
            draw(paint);
        }
        if self.has_outline() {
            paint
                .set_style(PaintStyle::Stroke)
                .set_color(self.style.outline)
                .set_stroke_width(self.style.thickness)
                .set_stroke_join(PaintJoin::Round);
            draw(paint);
        }
        if let Some(label) = &self.label {
            label.draw(canvas, self.bounds);
        }
    }
}
use crate::jayess_scene_image::SceneImage;
use crate::jayess_scene_shadow::Shadow;
