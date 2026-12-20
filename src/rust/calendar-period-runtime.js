export const calendarPeriodRuntime = `
use super::jayess_calendar_date::parse;
use jayess_jiff::Span;
use std::{cell::RefCell, rc::Rc};

type Period = Rc<RefCell<(Rc<str>, Rc<str>)>>;

pub(crate) fn period(iso: Rc<str>, mode: Rc<str>, week_start: f64) -> Option<Period> {
    let date = parse(&iso)?;
    let (start, end) = match mode.as_ref() {
        "date" => (date, date),
        "month" => (date.first_of_month(), date.last_of_month()),
        "year" => (date.first_of_year(), date.last_of_year()),
        "week" if (1.0..=7.0).contains(&week_start) && week_start.fract() == 0.0 => {
            let leading = (i64::from(date.weekday().to_monday_one_offset()) - week_start as i64)
                .rem_euclid(7);
            let start = date.checked_add(Span::new().days(-leading)).ok()?;
            let end = start.checked_add(Span::new().days(6)).ok()?;
            (start, end)
        }
        _ => return None,
    };
    (start.year() >= 0).then(|| {
        Rc::new(RefCell::new((
            Rc::from(start.to_string()),
            Rc::from(end.to_string()),
        )))
    })
}
`;
