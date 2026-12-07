use crate::jayess_scene_alignment::Distribution;
use crate::jayess_scene_flex::{resolve, Item};
use crate::jayess_scene_geometry::{flag, number};
use crate::jayess_scene_points::origin;
use crate::jayess_scene_size::{box_size, Size};
use crate::jayess_xml_tree::Element;
use skia_safe::Point;
use std::collections::VecDeque;

#[derive(Clone, Copy)]
enum Flow {
    None,
    Row,
    Column,
}

enum Position {
    Relative,
    Absolute,
    Fixed,
}

pub(crate) struct Layout {
    flow: Flow,
    padding: f32,
    gap: f32,
    used: Option<f32>,
    leading: f32,
    align: Distribution,
    stretch: bool,
    sizes: VecDeque<Size>,
    pub(crate) content_size: Size,
}

impl Layout {
    pub(crate) fn parse(
        element: &Element,
        size: Size,
        children: &[&Element],
    ) -> Result<Self, String> {
        let flow = match element.attributes.get("layout").map(String::as_str) {
            None | Some("none") => Flow::None,
            Some("row") => Flow::Row,
            Some("column") => Flow::Column,
            _ => return Err("'layout' requires none, row, or column".into()),
        };
        let padding = number(element, "padding", Some(0.0))?;
        let gap = number(element, "gap", Some(0.0))?;
        if padding < 0.0 || gap < 0.0 {
            return Err("layout padding and gap must be nonnegative".into());
        }
        let stretch = element
            .attributes
            .get("align")
            .is_some_and(|value| value == "stretch");
        let mut layout = Self {
            flow,
            padding,
            gap,
            used: None,
            leading: 0.0,
            align: if stretch {
                Distribution::Start
            } else {
                Distribution::parse(element, "align")?
            },
            stretch,
            sizes: VecDeque::new(),
            content_size: (
                (size.0 - padding * 2.0).max(0.0),
                (size.1 - padding * 2.0).max(0.0),
            ),
        };
        let justify = Distribution::parse(element, "justify")?;
        if !matches!(flow, Flow::None) {
            layout.distribute(justify, children)?;
        }
        Ok(layout)
    }

    fn position(&self, element: &Element) -> Result<Position, String> {
        match element.attributes.get("position").map(String::as_str) {
            Some("fixed") => Ok(Position::Fixed),
            Some("absolute") => Ok(Position::Absolute),
            Some("relative") => Ok(Position::Relative),
            None if matches!(self.flow, Flow::None) => Ok(Position::Absolute),
            None => Ok(Position::Relative),
            _ => Err("'position' requires absolute, relative, or fixed".into()),
        }
    }

    fn child_size(&self, element: &Element) -> Result<Size, String> {
        box_size(
            element,
            self.content_size,
            (element.name == "pixel").then_some((1.0, 1.0)),
        )
    }

    fn axes(&self, (width, height): Size) -> Size {
        match self.flow {
            Flow::Row => (width, height),
            Flow::Column => (height, width),
            Flow::None => unreachable!(),
        }
    }

    fn distribute(&mut self, justify: Distribution, children: &[&Element]) -> Result<(), String> {
        let area = self.axes(self.content_size);
        let row = matches!(self.flow, Flow::Row);
        let mut items = Vec::new();
        for child in children {
            if matches!(self.position(child)?, Position::Relative) {
                let base = self.axes(self.child_size(child)?);
                let item = Item::parse(child, base, area, row, self.stretch)?;
                if flag(child, "visible", true)? {
                    items.push(item);
                }
            }
        }
        let count = items.len();
        let available = f64::from(area.0) - f64::from(self.gap) * count.saturating_sub(1) as f64;
        let remaining = resolve(&mut items, available);
        self.sizes = items
            .into_iter()
            .map(|item| self.axes((item.main as f32, item.cross)))
            .collect();
        let (leading, extra_gap) = justify.spacing(remaining as f32, count);
        self.leading = leading;
        self.gap += extra_gap;
        Ok(())
    }

    pub(crate) fn place(
        &mut self,
        parent: Point,
        element: &Element,
        visible: bool,
    ) -> Result<(Point, Option<Size>), String> {
        let content = Point::new(parent.x + self.padding, parent.y + self.padding);
        match self.position(element)? {
            Position::Fixed => return Ok((origin(element)?, None)),
            Position::Absolute => {
                let point = origin(element)?;
                return Ok((Point::new(content.x + point.x, content.y + point.y), None));
            }
            Position::Relative => {}
        }
        if matches!(self.flow, Flow::None) {
            return Ok((content, None));
        }
        let size = if visible {
            self.sizes.pop_front().ok_or("missing planned flow size")?
        } else {
            self.child_size(element)?
        };
        let (main_size, cross_size) = self.axes(size);
        let cross = self
            .align
            .spacing((self.axes(self.content_size).1 - cross_size).max(0.0), 1)
            .0;
        let offset = self.used.map_or(self.leading, |length| length + self.gap);
        let (x, y) = match self.flow {
            Flow::Row => (content.x + offset, content.y + cross),
            Flow::Column => (content.x + cross, content.y + offset),
            Flow::None => unreachable!(),
        };
        if visible {
            let used = offset + main_size;
            if !used.is_finite() {
                return Err("flow layout overflowed".into());
            }
            self.used = Some(used);
        }
        Ok((Point::new(x, y), Some(size)))
    }
}
