import { renderScene, drawScene, parseScene, textValue, requestSceneFrame, tickSceneFrames } from "jayess:canvas";
import { formatClock, parseIso } from "jayess:date";
import { waitSync } from "jayess:async";
import { sleep } from "jayess:timers";
import { print } from "jayess:console";
import { Clock } from "@jayess/gui/clock";

function instant(iso) {
  const value = parseIso(iso);
  if (value === null) { throw "expected a test timestamp"; }
  return value;
}

function checkZones() {
  const spring = instant("2024-03-09T17:00:00.000Z");
  const shifted = formatClock(spring, { timeZone: "America/New_York", offset: { days: 1, hours: -1 }, showDate: true });
  if (shifted !== "2024-03-10 11:00:00") { throw "a calendar day lost the local time at the DST change"; }
  const elapsed = formatClock(spring, { timeZone: "America/New_York", offset: { hours: 24 }, showDate: true });
  if (elapsed !== "2024-03-10 13:00:00") { throw "elapsed hours were treated as a calendar day"; }
  const fall = instant("2024-11-03T17:00:00.000Z");
  const beforeFall = formatClock(fall, { timeZone: "America/New_York", offset: { days: -1 }, showDate: true });
  if (beforeFall !== "2024-11-02 12:00:00") { throw "a negative calendar day used elapsed hours"; }
  const leap = instant("2024-02-29T12:00:00.000Z");
  const previous = formatClock(leap, { timeZone: "UTC", offset: { years: -1, minutes: 1, seconds: -2 },
    showDate: true, hourCycle: 12 });
  if (previous !== "2023-02-28 12:00:58 PM") { throw "mixed offsets did not preserve leap day and clock units"; }
}

function main() {
  checkZones();
  const surface = renderScene(<scene w="250" h="36">
    <Clock id="clock" timeZone="Pacific/Auckland" offset={{ days: 1 }} showDate={true}/>
  </scene>);
  const before = textValue(surface, "clock");
  if (before === null || before === "") { throw "clock did not paint"; }
  waitSync(sleep(1100));
  if (!tickSceneFrames(surface) || textValue(surface, "clock") === before) { throw "clock did not advance"; }
  drawScene(surface, parseScene(<scene w="250" h="36"/>));
  if (requestSceneFrame(surface, "clock", 0) || tickSceneFrames(surface)) { throw "removed clock left a pending frame"; }
  print("Live clock, IANA zones, and signed offsets passed.");
  return 42;
}
