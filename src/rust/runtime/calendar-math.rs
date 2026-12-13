use jayess_jiff::{tz::TimeZone, Span, Timestamp, Zoned};
use std::error::Error;

pub(crate) type DateResult<T> = Result<T, Box<dyn Error>>;

pub(crate) fn zoned(millis: i64, zone: &str) -> DateResult<Zoned> {
    let zone = if zone.is_empty() {
        TimeZone::system()
    } else {
        TimeZone::get(zone)?
    };
    Ok(Timestamp::from_millisecond(millis)?.to_zoned(zone))
}

pub(crate) fn shift<T>(
    mut date: T,
    (years, months, days): (f64, f64, f64),
    add: impl Fn(T, Span) -> Result<T, jayess_jiff::Error>,
) -> DateResult<T> {
    if years != 0.0 {
        date = add(date, Span::new().try_years(whole(years)?)?)?;
    }
    if months != 0.0 {
        date = add(date, Span::new().try_months(whole(months)?)?)?;
    }
    if days != 0.0 {
        date = add(date, Span::new().try_days(whole(days)?)?)?;
    }
    Ok(date)
}

pub(crate) fn whole(value: f64) -> Result<i64, &'static str> {
    if value.fract() != 0.0 || value.abs() > 9_007_199_254_740_991.0 {
        return Err("expected a finite whole calendar offset or elapsed milliseconds in range");
    }
    Ok(value as i64)
}

pub(crate) fn checked<T>(operation: &str, result: DateResult<T>) -> T {
    result.unwrap_or_else(|error| {
        std::panic::resume_unwind(Box::new(("jayess:throw", format!("{operation}: {error}"))))
    })
}
