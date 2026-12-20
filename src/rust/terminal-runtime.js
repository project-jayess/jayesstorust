export const terminalRuntime = `
fn terminal_style(style: &str) -> Result<String, &'static str> {
    let direct = match style {
        "reset" => Some(0),
        "bold" => Some(1),
        "dim" => Some(2),
        "italic" => Some(3),
        "underline" => Some(4),
        _ => None,
    };
    const FOREGROUND: [&str; 8] = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
    const BACKGROUND: [&str; 8] = ["bgBlack", "bgRed", "bgGreen", "bgYellow", "bgBlue", "bgMagenta", "bgCyan", "bgWhite"];
    let code = direct
        .or_else(|| FOREGROUND.iter().position(|name| *name == style).map(|i| 30 + i))
        .or_else(|| BACKGROUND.iter().position(|name| *name == style).map(|i| 40 + i))
        .ok_or("terminal.ansi: unknown style")?;
    Ok(format!("\\x1b[{code}m"))
}

fn terminal_strip(input: &str) -> String {
    let mut output = String::new();
    let mut copied = 0;
    for (start, prefix) in input.match_indices("\\x1b[") {
        let body = start + prefix.len();
        let params = input[body..].bytes().take_while(|byte| (0x30..=0x3f).contains(byte)).count();
        let intermediate = input[body + params..].bytes().take_while(|byte| (0x20..=0x2f).contains(byte)).count();
        let end = body + params + intermediate;
        if matches!(input.as_bytes().get(end), Some(0x40..=0x7e)) {
            output.push_str(&input[copied..start]);
            copied = end + 1;
        }
    }
    output.push_str(&input[copied..]);
    output
}

fn terminal_cursor(row: f64, column: f64) -> Result<String, &'static str> {
    if ![row, column].into_iter().all(|value| value.fract() == 0.0 && (1.0..=u32::MAX as f64).contains(&value)) {
        return Err("terminal.cursorTo: expected positive whole coordinates");
    }
    Ok(format!("\\x1b[{row};{column}H"))
}

fn terminal_dimensions() -> Option<(u32, u32)> {
    let dimension = |key| std::env::var(key).ok()
        .and_then(|value| value.parse::<u32>().ok()).filter(|value| *value > 0);
    dimension("COLUMNS").zip(dimension("LINES"))
}

const TERMINAL_CLEAR_SCREEN: &str = "\\x1b[2J";
const TERMINAL_CLEAR_LINE: &str = "\\x1b[2K";
`;
