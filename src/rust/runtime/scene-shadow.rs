use crate::jayess_scene_geometry::parse_color;
use crate::jayess_xml_tree::Element;
use skia_safe::{BlurStyle, Canvas, Color, MaskFilter, Paint, PaintJoin, PaintStyle, Rect};

#[derive(PartialEq, Clone, Copy)]
pub(crate) struct Shadow {
    x: f32,
    y: f32,
    blur: f32,
    spread: f32,
    color: Color,
}

pub(crate) fn shadow(element: &Element) -> Result<Option<Shadow>, String> {
    let Some(spec) = element.attributes.get("shadow") else {
        return Ok(None);
    };
    parse(spec)
        .map(Some)
        .ok_or_else(|| format!("invalid 'shadow' on <{}>", element.name))
}

fn parse(spec: &str) -> Option<Shadow> {
    let color_start = spec.find(['#', 'r'])?;
    let (geometry, color) = spec.split_at(color_start);
    if !geometry.ends_with(char::is_whitespace) {
        return None;
    }
    let mut numbers = geometry.split_whitespace();
    let finite = |text: &str| text.parse::<f32>().ok().filter(|n| n.is_finite());
    let x = finite(numbers.next()?)?;
    let y = finite(numbers.next()?)?;
    let blur = finite(numbers.next().unwrap_or("0"))?;
    let spread = finite(numbers.next().unwrap_or("0"))?;
    if blur < 0.0 || spread < 0.0 || numbers.next().is_some() {
        return None;
    }
    Some(Shadow {
        x,
        y,
        blur,
        spread,
        color: parse_color(color)?,
    })
}

impl Shadow {
    pub(crate) fn fits(self, bounds: Rect) -> bool {
        let mut bounds = bounds.with_offset((self.x, self.y));
        let margin = self.spread + self.blur * 3.0;
        bounds.outset((margin, margin));
        bounds.is_finite()
    }

    pub(crate) fn draw(self, canvas: &Canvas, antialias: bool, draw: impl FnOnce(&Paint)) {
        let mut paint = Paint::default();
        paint.set_color(self.color).set_anti_alias(antialias);
        if self.spread > 0.0 {
            paint
                .set_style(PaintStyle::StrokeAndFill)
                .set_stroke_width(self.spread * 2.0)
                .set_stroke_join(PaintJoin::Round);
        }
        if self.blur > 0.0 {
            paint.set_mask_filter(MaskFilter::blur(BlurStyle::Normal, self.blur, None));
        }
        let saved = canvas.save();
        canvas.translate((self.x, self.y));
        draw(&paint);
        canvas.restore_to_count(saved);
    }
}
