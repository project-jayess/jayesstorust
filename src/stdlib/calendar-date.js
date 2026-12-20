import { nullable, recordType } from "../semantic/value-types.js";
import { calendarDateRuntime } from "../rust/calendar-date-runtime.js";
import { calendarMathRuntime } from "../rust/calendar-math-runtime.js";
import { calendarPeriodRuntime } from "../rust/calendar-period-runtime.js";
import { zonedDateRuntime } from "../rust/zoned-date-runtime.js";
import { jiffDependency } from "./date-dependencies.js";

const calendarSources = {
  "calendar-date": calendarDateRuntime,
  "calendar-math": calendarMathRuntime('std::panic::resume_unwind(Box::new(("jayess:throw", format!("{operation}: {error}"))))'),
  "calendar-period": calendarPeriodRuntime,
  "zoned-date": zonedDateRuntime,
};

export function calendarRuntime(name) {
  return {
    module: `jayess_${name.replaceAll("-", "_")}`,
    text: calendarSources[name],
  };
}

export const calendarDependency = {
  ...jiffDependency,
  support: [calendarRuntime("calendar-math")],
};

const date = recordType([["iso", "string"], ...["year", "month", "day", "weekday"].map((name) => [name, "number"])]);
const period = recordType([["start", "string"], ["end", "string"]]);
const offset = {
  projectedFields: ["years", "months", "days"].map((name) =>
    ({ name, type: "number", default: { kind: "number", value: 0 } })),
};
const operation = (symbol, parameterTypes, returnType) => ({
  rustPath: `crate::jayess_calendar_date::${symbol}`, dependency: calendarDependency, parameterTypes, returnType,
  runtimeSupport: [calendarRuntime("calendar-date")],
});

export const calendarDateBuiltins = [
  ["parseCalendarDate", operation("parse_date", ["string"], nullable(date))],
  ["calendarDate", operation("local_date", ["dateHandle", "string"], date)],
  ["shiftCalendarDate", operation("shift_date", ["string", offset], date)],
  ["tryShiftCalendarDate", operation("try_shift_date", ["string", offset], nullable(date))],
  ["calendarPeriod", {
    ...operation("period", ["string", "string", "number"], nullable(period)),
    rustPath: "crate::jayess_calendar_period::period",
    runtimeSupport: [calendarRuntime("calendar-date"), calendarRuntime("calendar-period")],
  }],
];
