import { join, mutable } from "jayess:array";
import { featureList } from "./cargo-dependencies.js";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function dateMembers() {
  const members = memberList();
  const handle = "dateHandle";
  const utc = mutable(["chrono"]);
  const calendar = mutable(["jiff"]);
  addTypedMember(members, "date", "isDate", "boolean", mutable([""]));
  addTypedMember(members, "date", "now", handle, featureList(), 0, utc);
  addTypedMember(members, "date", "fromUnixMillis", handle, mutable(["number"]), 1, utc);
  addTypedMember(members, "date", "parseIso", "dateHandle?", mutable(["string"]), 1, utc);
  addTypedMember(members, "date", "toIsoString", "string", mutable([handle]), 1, utc);
  addTypedMember(members, "date", "toUnixMillis", "number", mutable([handle]), 1, utc);
  addTypedMember(members, "date", "diffMillis", "number", mutable([handle, handle]), 2, utc);
  addTypedMember(members, "date", "addMillis", handle, mutable([handle, "number"]), 2, utc);
  for (const field of ["Year", "Month", "Day", "Hour", "Minute", "Second", "Millisecond"]) {
    addTypedMember(members, "date", join(["getUtc", field], ""), "number", mutable([handle]), 1, utc);
  }
  addTypedMember(members, "date", "formatClock", "string", mutable([handle, "record"]), 2, calendar);
  addTypedMember(members, "date", "parseCalendarDate", "record?", mutable(["string"]), 1, calendar);
  addTypedMember(members, "date", "calendarDate", "record", mutable([handle, "string"]), 2, calendar);
  addTypedMember(members, "date", "shiftCalendarDate", "record", mutable(["string", "record"]), 2, calendar);
  addTypedMember(members, "date", "tryShiftCalendarDate", "record?", mutable(["string", "record"]), 2, calendar);
  addTypedMember(members, "date", "calendarPeriod", "record?", mutable(["string", "string", "number"]), 3, calendar);
  return members;
}
