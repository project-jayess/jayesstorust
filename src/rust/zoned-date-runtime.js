export const zonedDateRuntime = `
use super::jayess_calendar_math::{checked, shift, whole, zoned, DateResult};
use jayess_jiff::SignedDuration;
use std::rc::Rc;

type Offset = (f64, f64, f64, f64, f64);
type Format = (Rc<str>, Offset, f64, bool);

pub(crate) fn format_clock(date: Rc<i64>, (zone, offset, cycle, show_date): Format) -> Rc<str> {
    Rc::from(checked(
        "date.formatClock",
        format(*date, &zone, offset, cycle, show_date),
    ))
}

fn format(
    millis: i64,
    zone: &str,
    offset: Offset,
    cycle: f64,
    show_date: bool,
) -> DateResult<String> {
    let pattern = match (cycle, show_date) {
        (24.0, false) => "%H:%M:%S",
        (24.0, true) => "%Y-%m-%d %H:%M:%S",
        (12.0, false) => "%I:%M:%S %p",
        (12.0, true) => "%Y-%m-%d %I:%M:%S %p",
        _ => return Err("hourCycle must be 12 or 24".into()),
    };
    let (years, days, hours, minutes, seconds) = offset;
    let date = shift(zoned(millis, zone)?, (years, 0.0, days), |date, span| {
        date.checked_add(span)
    })?;
    let elapsed = (hours * 3_600_000.0 + minutes * 60_000.0 + seconds * 1_000.0).round();
    let date = date.checked_add(SignedDuration::from_millis(whole(elapsed)?))?;
    Ok(date.strftime(pattern).to_string())
}
`;
