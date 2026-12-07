import { emitScalarSlotRead } from "./emit-scalar-slot.js";
import { threadValue, threadValueType } from "./emit-thread-values.js";
import { convertValue } from "./emit-union.js";
import { emitChannelWait } from "./emit-channel-wait.js";

export function emitChannel(operation, args, types, result) {
  const [channel, message] = args;
  const element = types[0].element;
  const bind = `let channel = ${channel};`;
  const lock = 'channel.0.lock().expect("Jayess channel lock poisoned")';
  switch (operation) {
    case "channel.create":
      return `{ let _ = ${channel}; std::sync::Arc::new((
        std::sync::Mutex::new((false, std::collections::VecDeque::<${threadValueType(result.element)}>::new())),
        std::sync::Condvar::new(),
      )) }`;
    case "channel.send": {
      const packed = threadValue(convertValue(message, types[1], element), element, true);
      return `{ ${bind} let value = ${packed}; let mut queue = ${lock};
        if queue.0 { drop(queue); panic!("Cannot send to a closed Jayess channel"); }
        queue.1.push_back(value);
        drop(queue);
        channel.1.notify_one();
      }`;
    }
    case "channel.receive":
    case "channel.receiveBlocking":
    case "channel.receiveWithin": {
      const { setup, queue } = emitChannelWait(operation, lock, message);
      return emitScalarSlotRead(`${bind} ${setup} let value = ${queue}.1.pop_front();
        let value = value.map(|item| ${threadValue("item", element, false)});`, element);
    }
    case "channel.close":
      return `{ ${bind} ${lock}.0 = true; channel.1.notify_all(); }`;
    case "channel.isClosed":
      return `{ ${bind} let closed = ${lock}.0; closed }`;
    default:
      throw new TypeError(`Unsupported channel intrinsic: ${operation}`);
  }
}
