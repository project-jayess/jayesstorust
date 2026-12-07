use crate::jayess_scene_geometry::number;
use crate::jayess_scene_size::{bounds, length, Size};
use crate::jayess_xml_tree::Element;

pub(crate) const FLEX_ATTRIBUTES: &[&str] = &["basis", "grow", "shrink"];

pub(crate) struct Item {
    pub(crate) main: f64,
    pub(crate) cross: f32,
    limits: (f64, f64),
    grow: f64,
    shrink: f64,
}

impl Item {
    pub(crate) fn parse(
        element: &Element,
        base: Size,
        area: Size,
        row: bool,
        stretch: bool,
    ) -> Result<Self, String> {
        if element.name == "pixel" {
            return Ok(Self {
                main: 1.0,
                cross: 1.0,
                limits: (1.0, 1.0),
                grow: 0.0,
                shrink: 0.0,
            });
        }
        let [main_min, main_max, cross_min, cross_max] = if row {
            ["min-width", "max-width", "min-height", "max-height"]
        } else {
            ["min-height", "max-height", "min-width", "max-width"]
        };
        let (min, max) = bounds(element, main_min, main_max, area.0)?;
        let main = length(element, "basis", area.0)?
            .unwrap_or(base.0)
            .clamp(min, max);
        let grow = number(element, "grow", Some(0.0))?;
        let shrink = number(element, "shrink", Some(0.0))?;
        if grow < 0.0 || shrink < 0.0 {
            return Err("flex grow and shrink must be nonnegative".into());
        }
        let cross = if stretch {
            let (min, max) = bounds(element, cross_min, cross_max, area.1)?;
            area.1.clamp(min, max)
        } else {
            base.1
        };
        Ok(Self {
            main: f64::from(main),
            cross,
            limits: (f64::from(min), f64::from(max)),
            grow: f64::from(grow),
            shrink: f64::from(shrink) * f64::from(main),
        })
    }
}

pub(crate) fn resolve(items: &mut [Item], available: f64) -> f64 {
    let total = |items: &[Item]| items.iter().map(|item| item.main).sum::<f64>();
    let mut remaining = available - total(items);
    let growing = remaining > 0.0;
    let mut weights = items
        .iter()
        .map(|item| if growing { item.grow } else { item.shrink })
        .collect::<Vec<_>>();
    loop {
        let weight: f64 = weights.iter().sum();
        if weight == 0.0 || remaining == 0.0 {
            break;
        }
        let mut frozen = false;
        for (item, weight_part) in items.iter_mut().zip(&mut weights) {
            let candidate = item.main + remaining * (*weight_part / weight);
            let limited = candidate.clamp(item.limits.0, item.limits.1);
            if limited != candidate {
                item.main = limited;
                *weight_part = 0.0;
                frozen = true;
            }
        }
        if !frozen {
            for (item, weight_part) in items.iter_mut().zip(&weights) {
                item.main += remaining * (*weight_part / weight);
            }
            break;
        }
        remaining = available - total(items);
    }
    (available - total(items)).max(0.0)
}
