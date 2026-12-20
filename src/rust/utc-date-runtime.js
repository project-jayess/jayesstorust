export const utcDateRuntime = `
fn utc_date(millis: i64) -> jayess_chrono::DateTime<jayess_chrono::Utc> {
    jayess_chrono::DateTime::from_timestamp_millis(millis).expect("validated Jayess date")
}

fn utc_now() -> i64 { jayess_chrono::Utc::now().timestamp_millis() }

fn utc_valid_millis(value: f64) -> bool {
    value.fract() == 0.0 && value.abs() <= 9_007_199_254_740_991.0
}

fn utc_from_millis(value: f64) -> Result<i64, &'static str> {
    use jayess_chrono::Datelike;
    if !utc_valid_millis(value) { return Err("expected whole milliseconds in range"); }
    jayess_chrono::DateTime::from_timestamp_millis(value as i64)
        .filter(|date| (0..=9999).contains(&date.year())).map(|date| date.timestamp_millis())
        .ok_or("UTC year is outside 0000..9999")
}

fn utc_add_millis(date: i64, amount: f64) -> Result<i64, &'static str> {
    if !utc_valid_millis(amount) { return Err("expected whole milliseconds in range"); }
    utc_from_millis(date as f64 + amount)
}

fn utc_iso(millis: i64) -> String {
    utc_date(millis).to_rfc3339_opts(jayess_chrono::SecondsFormat::Millis, true)
}

fn utc_parse_iso(text: &str) -> Option<i64> {
    if text.len() != 24 || !text.ends_with('Z') { return None; }
    jayess_chrono::DateTime::parse_from_rfc3339(text).ok()
        .filter(|date| date.timestamp_subsec_millis() < 1000 &&
            date.to_rfc3339_opts(jayess_chrono::SecondsFormat::Millis, true) == text)
        .map(|date| date.timestamp_millis())
}
`;
