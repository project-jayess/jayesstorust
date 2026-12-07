import { emitAggregate } from "./emit-object.js";

const poll = "::core::task::Poll";

export function prepareRustPollArgument(inner, value, setup, lifted, prepare) {
  // The nullable one-field tuple preserves Ready even when its field is null.
  const converted = prepare(`Option<(${inner},)>`, value, setup, lifted);
  const decode = (source) => `match ${source} {
    Some((value,)) => ${poll}::Ready(value),
    None => ${poll}::Pending,
  }`;
  return lifted ? `(${converted}).map(|state| ${decode("state")})` : decode(converted);
}

export function emitRustPollResult(pollType, call, borrowed, resultValue) {
  const value = resultValue(pollType.inner, "value", borrowed || pollType.borrowed);
  return `match ${call} {
    ${poll}::Ready(value) => Some(${emitAggregate([value])}),
    ${poll}::Pending => None,
  }`;
}
