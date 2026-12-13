import { calendarDependency, calendarRuntime } from "./calendar-date.js";

const zero = { kind: "number", value: 0 };
const offset = {
  allowNull: true,
  projectedFields: ["years", "days", "hours", "minutes", "seconds"].map((name) =>
    ({ name, type: "number", default: zero })),
};
const options = {
  projectedFields: [
    { name: "timeZone", type: "string", default: { kind: "string", value: "" } },
    { name: "offset", type: offset, default: { kind: "null" } },
    { name: "hourCycle", type: "number", default: { kind: "number", value: 24 } },
    { name: "showDate", type: "boolean", default: { kind: "boolean", value: false } },
  ],
};

export const zonedDateBuiltins = [
  ["formatClock", {
    rustPath: "crate::jayess_zoned_date::format_clock",
    dependency: calendarDependency, parameterTypes: ["dateHandle", options], returnType: "string",
    runtimeSupport: [calendarRuntime("zoned-date")],
  }],
];
