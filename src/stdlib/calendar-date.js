import { nullable, recordType } from "../semantic/value-types.js";

export function calendarRuntime(name) {
  return {
    module: `jayess_${name.replaceAll("-", "_")}`,
    source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
  };
}

export const calendarDependency = {
  name: "jiff", alias: "jayess_jiff", location: { version: "=0.2.23" },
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
