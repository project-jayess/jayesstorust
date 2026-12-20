import { emitThrow } from "./emit-exceptions.js";
import { utcDateRuntime } from "./utc-date-runtime.js";

const utcParts = {
  getUtcYear: "year()", getUtcMonth: "month()", getUtcDay: "day()",
  getUtcHour: "hour()", getUtcMinute: "minute()", getUtcSecond: "second()",
  getUtcMillisecond: "timestamp_subsec_millis()",
};

export function emitDate(operation, [first, second]) {
  const name = operation.slice("date.".length);
  if (utcParts[name]) {
    return `{ ${utcDateRuntime} use jayess_chrono::{Datelike as _, Timelike as _};
      f64::from(utc_date(*(${first})).${utcParts[name]}) }`;
  }
  if (name === "toUnixMillis") return `*(${first}) as f64`;
  if (name === "diffMillis") {
    return `{ let left = ${first}; let right = ${second}; (*left - *right) as f64 }`;
  }
  if (name === "toIsoString") return `{ ${utcDateRuntime} std::rc::Rc::<str>::from(utc_iso(*(${first}))) }`;
  if (name === "parseIso") return `{ ${utcDateRuntime} utc_parse_iso(&(${first})).map(std::rc::Rc::new) }`;
  const result = {
    now: "utc_from_millis(utc_now() as f64)",
    fromUnixMillis: `utc_from_millis(${first})`,
    addMillis: `{ let date = ${first}; let amount = ${second}; utc_add_millis(*date, amount) }`,
  }[name];
  return `{ ${utcDateRuntime}
    let millis = (${result}).unwrap_or_else(|message| {
      ${emitThrow(`format!("${operation}: {}", message)`)}
    });
    std::rc::Rc::new(millis)
  }`;
}
