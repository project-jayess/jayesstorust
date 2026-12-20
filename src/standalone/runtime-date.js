import { join } from "jayess:array";
import { utcDateRuntime } from "../rust/utc-date-runtime.js";

export function runtimeDateHandle() {
  return `
fn date_millis(value: &V) -> i64 { *native_payload::<i64>(value, "dateHandle") }
pub fn date_isDate(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "dateHandle") }
`;
}

export function runtimeUtcDate(alias) {
  return join(["\nmod utc_date_runtime {\nuse super::*;\nuse ", alias, " as jayess_chrono;\n", utcDateRuntime, `
use jayess_chrono::{Datelike as _, Timelike as _};

fn date_handle(millis: i64) -> V { V::native_value("dateHandle", millis) }
fn checked_date(value: Result<i64, &'static str>, operation: &str) -> V {
    date_handle(value.unwrap_or_else(|message| fault(&format!("date.{operation}: {message}"))))
}

pub fn date_now(_: Vec<V>) -> V { checked_date(utc_from_millis(utc_now() as f64), "now") }
pub fn date_fromUnixMillis(args: Vec<V>) -> V { checked_date(utc_from_millis(number(&args[0])), "fromUnixMillis") }
pub fn date_toUnixMillis(args: Vec<V>) -> V { V::Number(date_millis(&args[0]) as f64) }
pub fn date_toIsoString(args: Vec<V>) -> V { V::text(utc_iso(date_millis(&args[0]))) }
pub fn date_parseIso(args: Vec<V>) -> V { utc_parse_iso(text(&args[0])).map_or(V::Null, date_handle) }
pub fn date_addMillis(args: Vec<V>) -> V {
    checked_date(utc_add_millis(date_millis(&args[0]), number(&args[1])), "addMillis")
}
pub fn date_diffMillis(args: Vec<V>) -> V { V::Number((date_millis(&args[0]) - date_millis(&args[1])) as f64) }

macro_rules! date_parts {
    ($($name:ident => $field:ident),+ $(,)?) => {
        $(pub fn $name(args: Vec<V>) -> V { V::Number(utc_date(date_millis(&args[0])).$field().into()) })+
    };
}
date_parts! {
    date_getUtcYear => year, date_getUtcMonth => month, date_getUtcDay => day, date_getUtcHour => hour,
    date_getUtcMinute => minute, date_getUtcSecond => second, date_getUtcMillisecond => timestamp_subsec_millis,
}
}
pub use self::utc_date_runtime::*;
`], "");
}
