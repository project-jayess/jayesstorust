import { nullable } from "../semantic/value-types.js";
import { zonedDateBuiltins } from "./zoned-date.js";
import { calendarDateBuiltins } from "./calendar-date.js";

export const chronoDependency = { name: "chrono", alias: "jayess_chrono",
  location: { version: "=0.4.42", "default-features": false, features: ["std", "now"] } };
const date = "dateHandle";
const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `date.${name}`, parameterTypes, returnType, dependency: chronoDependency }];

export const dateBuiltins = new Map([
  ...zonedDateBuiltins,
  ...calendarDateBuiltins,
  operation("now", [], date),
  operation("fromUnixMillis", ["number"], date),
  operation("toUnixMillis", [date], "number"),
  operation("toIsoString", [date], "string"),
  ...["Year", "Month", "Day", "Hour", "Minute", "Second", "Millisecond"].map((part) =>
    operation(`getUtc${part}`, [date], "number")),
  operation("addMillis", [date, "number"], date),
  operation("diffMillis", [date, date], "number"),
  operation("parseIso", ["string"], nullable(date)),
  ["isDate", { intrinsic: "date.isDate", parameterTypes: ["any"], returnType: "boolean" }],
]);
