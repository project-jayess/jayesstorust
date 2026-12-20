import { join } from "jayess:array";
import { calendarDateRuntime } from "../rust/calendar-date-runtime.js";
import { calendarMathRuntime } from "../rust/calendar-math-runtime.js";
import { calendarPeriodRuntime } from "../rust/calendar-period-runtime.js";
import { zonedDateRuntime } from "../rust/zoned-date-runtime.js";

function calendarModule(name, alias, content) {
  return join(["\nmod ", name, " {\nuse ", alias, " as jayess_jiff;\n", content, "\n}\n"], "");
}

export function runtimeCalendar(alias) {
  const math = calendarMathRuntime('super::fault(&format!("{operation}: {error}"))');
  return join([
    calendarModule("jayess_calendar_math", alias, math),
    calendarModule("jayess_calendar_date", alias, calendarDateRuntime),
    calendarModule("jayess_calendar_period", alias, calendarPeriodRuntime),
    calendarModule("jayess_zoned_date", alias, zonedDateRuntime),
    `
fn calendar_fields(value: Rc<RefCell<(Rc<str>, f64, f64, f64, f64)>>) -> V {
    let value = value.borrow();
    V::record(vec![("iso", V::text(&value.0)), ("year", V::Number(value.1)), ("month", V::Number(value.2)),
        ("day", V::Number(value.3)), ("weekday", V::Number(value.4))])
}

fn calendar_option(fields: &BTreeMap<String, V>, name: &str, default: f64) -> f64 {
    fields.get(name).map_or(default, number)
}

fn calendar_offset(value: &V) -> (f64, f64, f64) {
    with_object_fields(value, |fields|
        (calendar_option(fields, "years", 0.0), calendar_option(fields, "months", 0.0), calendar_option(fields, "days", 0.0)))
}

pub fn date_parseCalendarDate(args: Vec<V>) -> V {
    jayess_calendar_date::parse_date(Rc::from(text(&args[0]))).map_or(V::Null, calendar_fields)
}

pub fn date_calendarDate(args: Vec<V>) -> V {
    calendar_fields(jayess_calendar_date::local_date(Rc::new(date_millis(&args[0])), Rc::from(text(&args[1]))))
}

pub fn date_shiftCalendarDate(args: Vec<V>) -> V {
    calendar_fields(jayess_calendar_date::shift_date(Rc::from(text(&args[0])), calendar_offset(&args[1])))
}

pub fn date_tryShiftCalendarDate(args: Vec<V>) -> V {
    jayess_calendar_date::try_shift_date(Rc::from(text(&args[0])), calendar_offset(&args[1])).map_or(V::Null, calendar_fields)
}

pub fn date_calendarPeriod(args: Vec<V>) -> V {
    jayess_calendar_period::period(Rc::from(text(&args[0])), Rc::from(text(&args[1])), number(&args[2]))
        .map_or(V::Null, |period| {
            let period = period.borrow();
            V::record(vec![("start", V::text(&period.0)), ("end", V::text(&period.1))])
        })
}
`], "");
}
