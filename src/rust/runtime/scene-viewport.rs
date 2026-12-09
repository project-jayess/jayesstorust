use crate::jayess_xml_tree::Element;
use skia_safe::{Point, Rect};

pub(crate) const ATTRIBUTES: &[&str] = &["overflow", "overflow-x", "overflow-y"];
pub(crate) type Offset = [f32; 2];
const BAR_SIZE: f32 = 8.0;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Mode {
    Visible,
    Hidden,
    Auto,
    Scroll,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) struct Overflow([Mode; 2]);

impl Overflow {
    pub(crate) fn parse(element: &Element, visible: bool) -> Result<Self, String> {
        let parse = |name, default| match element.attributes.get(name).map(String::as_str) {
            None => Ok(default),
            Some("visible") => Ok(Mode::Visible),
            Some("hidden") => Ok(Mode::Hidden),
            Some("auto") => Ok(Mode::Auto),
            Some("scroll") => Ok(Mode::Scroll),
            _ => Err(format!(
                "'{name}' requires visible, hidden, auto, or scroll"
            )),
        };
        let all = parse(
            "overflow",
            if visible { Mode::Visible } else { Mode::Hidden },
        )?;
        let overflow = Self([parse("overflow-x", all)?, parse("overflow-y", all)?]);
        if overflow.enabled().into_iter().any(|enabled| enabled)
            && element.attributes.get("id").is_none_or(String::is_empty)
        {
            return Err("scrollable elements require an id".into());
        }
        Ok(overflow)
    }

    pub(crate) fn visible(self) -> [bool; 2] {
        self.0.map(|mode| mode == Mode::Visible)
    }

    pub(crate) fn enabled(self) -> [bool; 2] {
        self.0.map(|mode| matches!(mode, Mode::Auto | Mode::Scroll))
    }
}

#[derive(Clone, Copy, PartialEq)]
pub(crate) struct Viewport {
    pub(crate) bounds: Rect,
    pub(crate) visible: Rect,
    pub(crate) overflow: Overflow,
    sizes: Offset,
    bars: [bool; 2],
}

impl Viewport {
    pub(crate) fn measure<T>(
        bounds: Rect,
        overflow: Overflow,
        mut measure: impl FnMut(Rect) -> (T, Offset),
    ) -> (Self, T) {
        let mut bars = overflow.0.map(|mode| mode == Mode::Scroll);
        loop {
            let mut visible = bounds;
            if bars[0] {
                visible.bottom = (visible.bottom - BAR_SIZE).max(visible.top);
            }
            if bars[1] {
                visible.right = (visible.right - BAR_SIZE).max(visible.left);
            }
            let (layout, sizes) = measure(visible);
            let viewport = Self {
                bounds,
                visible,
                overflow,
                sizes,
                bars,
            };
            let range = viewport.range();
            let required = core::array::from_fn(|axis| {
                bars[axis] || overflow.0[axis] == Mode::Auto && range[axis] > 0.0
            });
            if bars == required {
                return (viewport, layout);
            }
            bars = required;
        }
    }

    pub(crate) fn clip(&self, mut parent: Rect) -> Rect {
        let [x, y] = self.overflow.visible();
        if !x {
            parent.left = parent.left.max(self.visible.left);
            parent.right = parent.right.min(self.visible.right);
        }
        if !y {
            parent.top = parent.top.max(self.visible.top);
            parent.bottom = parent.bottom.min(self.visible.bottom);
        }
        parent
    }

    fn range(&self) -> Offset {
        let enabled = self.overflow.enabled();
        let fit = [self.visible.width(), self.visible.height()];
        core::array::from_fn(|axis| {
            if enabled[axis] {
                (self.sizes[axis] - fit[axis]).max(0.0)
            } else {
                0.0
            }
        })
    }

    pub(crate) fn clamp(&self, offset: Offset) -> Offset {
        let range = self.range();
        core::array::from_fn(|i| offset[i].clamp(0.0, range[i]))
    }

    pub(crate) fn wheel(&self, from: Offset, [x, y]: Offset) -> Offset {
        let enabled = self.overflow.enabled();
        let horizontal = if x == 0.0 && enabled[0] && !enabled[1] {
            y
        } else {
            x
        };
        self.clamp([from[0] + horizontal, from[1] + y])
    }

    pub(crate) fn follow(&self, from: Offset, rect: Rect) -> Offset {
        let starts = [rect.left - self.visible.left, rect.top - self.visible.top];
        let ends = [
            rect.right - self.visible.right,
            rect.bottom - self.visible.bottom,
        ];
        self.clamp(core::array::from_fn(|axis| {
            if starts[axis] < from[axis] {
                starts[axis]
            } else {
                from[axis].max(ends[axis])
            }
        }))
    }

    pub(crate) fn bar(&self, axis: usize, offset: Offset) -> Option<Bar> {
        if !self.bars[axis] {
            return None;
        }
        let b = self.bounds;
        let v = self.visible;
        let track = if axis == 0 {
            Rect::new(b.left, v.bottom, v.right, b.bottom)
        } else {
            Rect::new(v.right, b.top, b.right, v.bottom)
        };
        if track.is_empty() {
            return None;
        }
        let length = if axis == 0 {
            track.width()
        } else {
            track.height()
        };
        let range = self.range()[axis];
        let thumb_size = (length * length / (length + range)).clamp(BAR_SIZE.min(length), length);
        let travel = length - thumb_size;
        let position = if range == 0.0 {
            0.0
        } else {
            offset[axis] / range * travel
        };
        let thumb = if axis == 0 {
            Rect::from_xywh(track.left + position, track.top, thumb_size, track.height())
        } else {
            Rect::from_xywh(track.left, track.top + position, track.width(), thumb_size)
        };
        Some(Bar {
            track,
            thumb,
            axis,
            travel,
            range,
        })
    }
}

pub(crate) struct Bar {
    pub(crate) track: Rect,
    pub(crate) thumb: Rect,
    axis: usize,
    travel: f32,
    range: f32,
}

impl Bar {
    pub(crate) fn thumb_start(&self) -> f32 {
        if self.axis == 0 {
            self.thumb.left
        } else {
            self.thumb.top
        }
    }

    pub(crate) fn grab(&self, point: Point) -> f32 {
        use skia_safe::Contains;
        if self.thumb.contains(point) {
            component(point, self.axis) - self.thumb_start()
        } else if self.axis == 0 {
            self.thumb.width() * 0.5
        } else {
            self.thumb.height() * 0.5
        }
    }

    pub(crate) fn drag(&self, point: Point, grab: f32, mut offset: Offset) -> Offset {
        if self.travel > 0.0 {
            let origin = if self.axis == 0 {
                self.track.left
            } else {
                self.track.top
            };
            offset[self.axis] =
                (component(point, self.axis) - origin - grab) / self.travel * self.range;
        }
        offset
    }
}

fn component(point: Point, axis: usize) -> f32 {
    if axis == 0 {
        point.x
    } else {
        point.y
    }
}
