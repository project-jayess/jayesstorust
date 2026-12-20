export const runtimeColor = `
const COLOR_FIELDS: [&str; 4] = ["red", "green", "blue", "alpha"];

fn checked_color(color: JayessColor, operation: &str) -> JayessColor {
    if !valid_gui_color(color) { fault(&format!("{operation}: expected integer RGB channels in 0..255 and alpha in 0..1")); }
    color
}

fn color_value(color: JayessColor) -> V { number_record(COLOR_FIELDS, color) }
fn color_fields(value: &V, operation: &str) -> JayessColor { checked_color(number_fields(value, COLOR_FIELDS), operation) }

pub fn color_rgb(args: Vec<V>) -> V {
    color_value(checked_color((number(&args[0]), number(&args[1]), number(&args[2]), 1.0), "color.rgb"))
}
pub fn color_rgba(args: Vec<V>) -> V {
    color_value(checked_color((number(&args[0]), number(&args[1]), number(&args[2]), number(&args[3])), "color.rgba"))
}
pub fn color_parse(args: Vec<V>) -> V {
    let color = parse_gui_color(text(&args[0])).unwrap_or_else(|| fault("color.parse: invalid color text"));
    color_value(checked_color(color, "color.parse"))
}

pub fn color_toHex(args: Vec<V>) -> V { V::text(gui_color_hex(color_fields(&args[0], "color.toHex"))) }

pub fn color_withAlpha(args: Vec<V>) -> V {
    let (r, g, b, _) = color_fields(&args[0], "color.withAlpha");
    color_value(checked_color((r, g, b, number(&args[1])), "color.withAlpha"))
}

fn color_mixed(left: JayessColor, right: JayessColor, value: &V, operation: &str) -> V {
    color_value(mix_gui_color(left, right, number(value)).unwrap_or_else(|| fault(&format!("{operation}: expected an amount in 0..1"))))
}

pub fn color_mix(args: Vec<V>) -> V {
    let operation = "color.mix";
    color_mixed(color_fields(&args[0], operation), color_fields(&args[1], operation), &args[2], operation)
}

fn color_shade(args: &[V], channel: f64, operation: &str) -> V {
    let from = color_fields(&args[0], operation);
    color_mixed(from, (channel, channel, channel, from.3), &args[1], operation)
}

pub fn color_lighten(args: Vec<V>) -> V { color_shade(&args, 255.0, "color.lighten") }
pub fn color_darken(args: Vec<V>) -> V { color_shade(&args, 0.0, "color.darken") }
`;
