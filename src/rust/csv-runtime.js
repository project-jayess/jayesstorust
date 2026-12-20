export const csvParser = `
fn parse_csv<T, R>(
    input: &str,
    field: impl Fn(String) -> T,
    row_value: impl Fn(Vec<T>) -> R,
) -> Result<Vec<R>, &'static str> {
    #[derive(PartialEq)]
    enum Field { Start, Plain, Quoted, Closed }
    let malformed = "csv.parse: malformed quoted field";
    let mut chars = input.chars().peekable();
    let mut state = Field::Start;
    let mut rows = Vec::new();
    let mut row = Vec::new();
    let mut cell = String::new();
    while let Some(ch) = chars.next() {
        if state == Field::Quoted {
            if ch != '"' {
                cell.push(ch);
            } else if chars.next_if_eq(&'"').is_some() {
                cell.push('"');
            } else {
                state = Field::Closed;
            }
            continue;
        }
        match ch {
            '\\r' => {},
            ',' | '\\n' => {
                row.push(field(std::mem::take(&mut cell)));
                if ch == '\\n' { rows.push(row_value(std::mem::take(&mut row))); }
                state = Field::Start;
            }
            '"' if state == Field::Start => state = Field::Quoted,
            '"' => return Err(malformed),
            _ if state == Field::Closed => return Err(malformed),
            _ => {
                cell.push(ch);
                state = Field::Plain;
            }
        }
    }
    if state == Field::Quoted { return Err(malformed); }
    if state != Field::Start || !row.is_empty() {
        row.push(field(cell));
        rows.push(row_value(row));
    }
    Ok(rows)
}
`;

export const csvWriter = `
fn append_csv_cell(output: &mut String, cell: &str) {
    if cell.is_empty() || cell.contains([',', '"', '\\r', '\\n']) {
        output.push('"');
        for ch in cell.chars() {
            if ch == '"' { output.push('"'); }
            output.push(ch);
        }
        output.push('"');
    } else {
        output.push_str(cell);
    }
}
`;
