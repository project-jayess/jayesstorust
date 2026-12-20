use jayess_browser_http::{header, HeaderMap, StatusCode};
use std::borrow::Cow;

fn bounds(value: &str, length: usize) -> Option<(usize, usize)> {
    let (start, end) = value.split_once('-')?;
    if start.is_empty() {
        let count = end.parse::<usize>().ok()?;
        return (length > 0 && count > 0).then(|| (length.saturating_sub(count), length - 1));
    }
    let start = start.parse::<usize>().ok()?;
    let mut end = if end.is_empty() {
        length.checked_sub(1)?
    } else {
        end.parse().ok()?
    };
    end = end.min(length.saturating_sub(1));
    (start < length && start <= end).then_some((start, end))
}

pub(crate) fn select(
    headers: &HeaderMap,
    bytes: &'static [u8],
) -> (StatusCode, Cow<'static, [u8]>, Option<String>) {
    let length = bytes.len();
    let range = headers
        .get(header::RANGE)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("bytes="))
        .filter(|value| !value.contains(','));
    let Some(range) = range else {
        return (StatusCode::OK, Cow::Borrowed(bytes), None);
    };
    match bounds(range, length) {
        Some((start, end)) => (
            StatusCode::PARTIAL_CONTENT,
            Cow::Borrowed(&bytes[start..=end]),
            Some(format!("bytes {start}-{end}/{length}")),
        ),
        None => (
            StatusCode::RANGE_NOT_SATISFIABLE,
            Cow::Borrowed(b""),
            Some(format!("bytes */{length}")),
        ),
    }
}
