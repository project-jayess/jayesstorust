use skia_safe::Point;
use std::rc::Rc;

type Label = Option<Rc<str>>;
pub(crate) type InputFields = (
    Rc<str>,
    Option<f64>,
    Option<f64>,
    Label,
    Label,
    Label,
    bool,
    bool,
    bool,
    bool,
    Option<f64>,
    Option<f64>,
    Label,
    bool,
);

pub(crate) struct Input {
    pub(crate) kind: Rc<str>,
    pub(crate) x: Option<f64>,
    pub(crate) y: Option<f64>,
    pub(crate) button: Label,
    pub(crate) key: Label,
    pub(crate) text: Label,
    pub(crate) shortcut: bool,
    pub(crate) shift: bool,
    pub(crate) wheel: [f32; 2],
    pub(crate) composing: bool,
}

impl From<InputFields> for Input {
    fn from(
        (kind, x, y, button, key, text, ctrl, shift, alt, meta, dx, dy, mode, composing): InputFields,
    ) -> Self {
        let scale = if mode.as_deref() == Some("line") {
            40.0
        } else {
            1.0
        };
        let wheel = [dx, dy].map(|delta| {
            let amount = delta.unwrap_or_default() as f32 * scale;
            if amount.is_finite() {
                amount
            } else {
                0.0
            }
        });
        Self {
            kind,
            x,
            y,
            button,
            key,
            text,
            shortcut: meta || (ctrl && !alt),
            shift,
            wheel,
            composing,
        }
    }
}

impl Input {
    pub(crate) fn point(&self) -> Option<Point> {
        let point = Point::new(self.x? as f32, self.y? as f32);
        point.is_finite().then_some(point)
    }
}
