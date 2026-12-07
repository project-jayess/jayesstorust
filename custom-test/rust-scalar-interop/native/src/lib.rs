pub fn choose(enabled: bool, text: String) -> String {
    if enabled { text } else { String::new() }
}

pub fn trim(text: &str) -> &str {
    text.trim()
}

pub fn label() -> &'static str {
    "rust"
}

pub fn inspect(text: &str) {
    assert_eq!(text, "ready");
}

pub fn accepts(text: &str, enabled: bool) -> bool {
    enabled && text == "ready"
}

pub fn optional_trim(text: Option<&str>) -> Option<&str> {
    text.map(str::trim)
}

pub fn optional_owned(text: Option<String>) -> Option<String> {
    text
}

pub fn optional_number(value: Option<f64>, enabled: Option<bool>) -> Option<f64> {
    if enabled == Some(true) { value } else { None }
}

pub fn append_byte(mut data: Vec<u8>) -> Vec<u8> {
    data.push(42);
    data
}

pub fn tail_bytes(data: &[u8]) -> &[u8] {
    &data[1..]
}

pub fn optional_bytes(data: Option<&[u8]>) -> Option<Vec<u8>> {
    data.map(<[u8]>::to_vec)
}

pub fn first_byte(data: &[u8], _unused: f64) -> f64 {
    f64::from(data[0])
}

pub fn checked_text(text: &str, enabled: bool) -> Result<Option<&str>, String> {
    if text.is_empty() {
        Err("empty input".to_owned())
    } else {
        Ok(enabled.then_some(text))
    }
}

pub fn validate(enabled: bool) -> Result<(), &'static str> {
    if enabled { Ok(()) } else { Err("disabled") }
}

pub fn describe_buffer(data: &[u8]) -> Result<(f64, (bool, &[u8]), Option<String>), &'static str> {
    if data.is_empty() {
        return Err("empty buffer");
    }
    Ok((data.len() as f64, (true, data), Some(String::from("ready"))))
}

pub fn optional_tuple(enabled: bool) -> Option<(f64,)> {
    enabled.then_some((42.0,))
}

pub fn read_tuple(input: (&str, (&[u8], Option<bool>)), _side_effect: f64) -> (String, f64) {
    let (label, (bytes, enabled)) = input;
    if enabled == Some(true) { (label.to_owned(), f64::from(bytes[0])) }
    else { (String::new(), 0.0) }
}

pub fn read_optional_tuple(input: Option<(&str, Option<(&[u8], Option<bool>)>)>) -> f64 {
    match input {
        Some(("ready", Some((data, Some(true))))) => f64::from(data[0]),
        Some((_, Some((_, None)))) => 2.0,
        Some((_, None)) => 1.0,
        _ => 0.0,
    }
}

pub fn add_sample(mut samples: Vec<f64>) -> Vec<f64> {
    samples.push(2.0);
    samples
}

pub fn tail_samples(samples: &[f64]) -> &[f64] {
    &samples[1..]
}

pub fn flags() -> &'static [bool] {
    &[true, false]
}

pub fn verify_flags(flags: Option<&[bool]>) -> bool {
    flags == Some(&[true, false])
}

pub fn sample_count(samples: &[f64], _side_effect: f64) -> f64 {
    samples.len() as f64
}
