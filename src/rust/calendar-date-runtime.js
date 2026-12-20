export const calendarDateRuntime = `
use super::jayess_calendar_math::{checked, shift, zoned, DateResult};
use jayess_jiff::civil::Date;
use std::{cell::RefCell, rc::Rc};

type Fields = Rc<RefCell<(Rc<str>, f64, f64, f64, f64)>>;

fn fields(date: Date) -> Fields {
    Rc::new(RefCell::new((
        Rc::from(date.to_string()),
        f64::from(date.year()),
        f64::from(date.month()),
        f64::from(date.day()),
        f64::from(date.weekday().to_monday_one_offset()),
    )))
}

pub(crate) fn parse(text: &str) -> Option<Date> {
    if text.len() != 10 {
        return None;
    }
    let date: Date = text.parse().ok()?;
    (date.year() >= 0 && date.to_string() == text).then_some(date)
}

fn supported(date: Date) -> DateResult<Fields> {
    if date.year() < 0 {
        return Err("calendar dates range from 0000-01-01 to 9999-12-31".into());
    }
    Ok(fields(date))
}

pub(crate) fn parse_date(text: Rc<str>) -> Option<Fields> {
    parse(&text).map(fields)
}

pub(crate) fn local_date(date: Rc<i64>, zone: Rc<str>) -> Fields {
    checked(
        "date.calendarDate",
        zoned(*date, &zone).and_then(|value| supported(value.date())),
    )
}

pub(crate) fn shift_date(text: Rc<str>, offset: (f64, f64, f64)) -> Fields {
    checked("date.shiftCalendarDate", shift_fields(&text, offset))
}

pub(crate) fn try_shift_date(text: Rc<str>, offset: (f64, f64, f64)) -> Option<Fields> {
    shift_fields(&text, offset).ok()
}

fn shift_fields(text: &str, offset: (f64, f64, f64)) -> DateResult<Fields> {
    let date = parse(text).ok_or("expected a date in YYYY-MM-DD format")?;
    supported(shift(date, offset, Date::checked_add)?)
}
`;
