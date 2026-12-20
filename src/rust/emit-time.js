import { emitThrow } from "./emit-exceptions.js";

const millis = "crate::_jayess_monotonic_millis()";
const conversions = {
  "time.elapsed": `|value| ${millis} - value`,
  "time.seconds": "|value| value * 1_000.0",
  "time.minutes": "|value| value * 60_000.0",
};

export function emitTime(operation, [arg]) {
  if (operation === "time.millis") return millis;
  const failure = `.unwrap_or_else(|error| { ${emitThrow("error")} })`;
  if (operation === "time.formatDuration") {
    return `std::rc::Rc::<str>::from(crate::_jayess_format_duration(${arg})${failure})`;
  }
  return `crate::_jayess_checked_duration(${arg}, "${operation}", ${conversions[operation]})${failure}`;
}
