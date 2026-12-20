export const colorRuntime = `
type JayessColor = (f64, f64, f64, f64);

fn valid_gui_color((red, green, blue, alpha): JayessColor) -> bool {
    [red, green, blue].into_iter().all(|value| value.fract() == 0.0 && (0.0..=255.0).contains(&value)) &&
        (0.0..=1.0).contains(&alpha)
}

fn parse_gui_color(input: &str) -> Option<JayessColor> {
    let input = input.trim();
    if let Some(hex) = input.strip_prefix('#') {
        let digit = |byte: u8| (byte as char).to_digit(16);
        let short = |byte| digit(byte).map(|value| f64::from(value * 17));
        let pair = |high, low| Some(f64::from(digit(high)? * 16 + digit(low)?));
        return match *hex.as_bytes() {
            [r, g, b] => Some((short(r)?, short(g)?, short(b)?, 1.0)),
            [r1, r2, g1, g2, b1, b2] => Some((pair(r1, r2)?, pair(g1, g2)?, pair(b1, b2)?, 1.0)),
            _ => None,
        };
    }
    let (name, fields) = input.split_once('(')?;
    let mut fields = fields.strip_suffix(')')?.split(',');
    let mut channel = || fields.next()?.trim().parse::<f64>().ok();
    let red = channel()?;
    let green = channel()?;
    let blue = channel()?;
    let alpha = match name { "rgb" => 1.0, "rgba" => channel()?, _ => return None };
    fields.next().is_none().then_some((red, green, blue, alpha))
}

fn mix_gui_color(left: JayessColor, right: JayessColor, amount: f64) -> Option<JayessColor> {
    if !(0.0..=1.0).contains(&amount) { return None; }
    let part = |left: f64, right| left + (right - left) * amount;
    Some((part(left.0, right.0).round(), part(left.1, right.1).round(), part(left.2, right.2).round(), part(left.3, right.3)))
}

fn gui_color_hex((r, g, b, _): JayessColor) -> String { format!("#{:02x}{:02x}{:02x}", r as u8, g as u8, b as u8) }
`;
