import { emitThrow } from "./emit-exceptions.js";

export function emitChannelWait(operation, lock, milliseconds) {
  const condition = "|queue| !queue.0 && queue.1.is_empty()";
  const checked = '.expect("Jayess channel lock poisoned")';
  if (operation === "channel.receiveBlocking") {
    return { setup: "", queue: `channel.1.wait_while(${lock}, ${condition})${checked}` };
  }
  if (operation === "channel.receiveWithin") {
    const invalid = emitThrow('"channel.receiveWithin: expected a supported whole nonnegative timeout in milliseconds"');
    return {
      setup: `let millis = ${milliseconds};
        if !(millis >= 0.0 && millis < u64::MAX as f64 && millis.fract() == 0.0) { ${invalid} }
        let timeout = std::time::Duration::from_millis(millis as u64);
        if std::time::Instant::now().checked_add(timeout).is_none() { ${invalid} }`,
      queue: `channel.1.wait_timeout_while(${lock}, timeout, ${condition})${checked}.0`,
    };
  }
  return { setup: "", queue: lock };
}
