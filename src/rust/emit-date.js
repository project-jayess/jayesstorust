import { emitThrow } from "./emit-exceptions.js";

const utcParts = {
  getUtcYear: "year()", getUtcMonth: "month()", getUtcDay: "day()",
  getUtcHour: "hour()", getUtcMinute: "minute()", getUtcSecond: "second()",
  getUtcMillisecond: "timestamp_subsec_millis()",
};
const chrono = "jayess_chrono";
const iso = (date) => `${date}.to_rfc3339_opts(${chrono}::SecondsFormat::Millis, true)`;
const calendarDate = (value) => `${chrono}::DateTime::from_timestamp_millis(*(${value})).expect("validated Jayess date")`;

function construct(operation, timestamp, value) {
  const invalid = emitThrow(`"${operation}: expected whole milliseconds in range"`);
  const outside = emitThrow(`"${operation}: UTC year is outside 0000..9999"`);
  return `{
    use ${chrono}::Datelike as _;
    ${value}
    let millis: f64 = ${timestamp};
    if millis.fract() != 0.0 || millis.abs() > 9_007_199_254_740_991.0 { ${invalid} }
    let date = ${chrono}::DateTime::from_timestamp_millis(millis as i64)
      .filter(|date| (0..=9999).contains(&date.year())).unwrap_or_else(|| { ${outside} });
    std::rc::Rc::new(date.timestamp_millis())
  }`;
}

export function emitDate(operation, [first, second]) {
  const name = operation.slice("date.".length);
  if (utcParts[name]) {
    return `{ use ${chrono}::{Datelike as _, Timelike as _}; let date = ${calendarDate(first)}; f64::from(date.${utcParts[name]}) }`;
  }
  switch (name) {
    case "now": return construct(operation, `${chrono}::Utc::now().timestamp_millis() as f64`, "");
    case "fromUnixMillis": return construct(operation, first, "");
    case "addMillis":
      return construct(operation, "*date as f64 + amount",
        `let date = ${first}; let amount: f64 = ${second};
          if amount.fract() != 0.0 || amount.abs() > 9_007_199_254_740_991.0 {
            ${emitThrow('"date.addMillis: expected whole milliseconds in range"')}
          }`);
    case "diffMillis":
      return `{ let left = ${first}; let right = ${second}; (*left - *right) as f64 }`;
    case "toUnixMillis": return `*(${first}) as f64`;
    case "toIsoString": return `{ let date = ${calendarDate(first)}; std::rc::Rc::<str>::from(${iso("date")}) }`;
    case "parseIso":
      return `{
        let text = ${first};
        if text.len() != 24 || !text.ends_with('Z') { None } else {
          ${chrono}::DateTime::parse_from_rfc3339(&text).ok()
            .filter(|date| date.timestamp_subsec_millis() < 1000 && ${iso("date")} == text.as_ref())
            .map(|date| std::rc::Rc::new(date.timestamp_millis()))
        }
      }`;
    default: throw new TypeError(`Unsupported date intrinsic: ${operation}`);
  }
}
