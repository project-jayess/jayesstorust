import { threadValue } from "./emit-thread-values.js";
import { emitThreadJoin } from "./emit-thread-join.js";
import { emitWorkerOutcome } from "./emit-worker-rejection.js";

export function emitThreadSpawn(worker, argumentsCode, argumentType) {
  const args = argumentType.fields.map(([, type], index) => threadValue(`values.${index}`, type, false));
  const call = `${worker.rustPath}(${args.join(", ")})`;
  const result = worker.throws === undefined ? threadValue(call, worker.returnType, true)
    : emitWorkerOutcome(call, worker.returnType, worker.throws);
  return `{ let values = ${threadValue(argumentsCode, argumentType, true)};
    let worker = std::thread::spawn(move || ${result});
    std::rc::Rc::new(std::cell::RefCell::new(Some(worker))) }`;
}

export function emitThread(operation, args, types) {
  switch (operation) {
    case "thread.join":
    case "thread.joinResult":
      return emitThreadJoin(args[0], types[0], operation === "thread.joinResult");
    case "thread.sleep":
      return `{ let millis = ${args[0]};
        assert!(millis >= 0.0 && millis.fract() == 0.0 && millis < u64::MAX as f64, "Jayess sleep requires whole nonnegative milliseconds");
        std::thread::sleep(std::time::Duration::from_millis(millis as u64)); }`;
    case "thread.hardwareConcurrency":
      return "std::thread::available_parallelism().map_or(1.0, |count| count.get() as f64)";
    case "thread.currentId":
      return 'std::rc::Rc::<str>::from(format!("{:?}", std::thread::current().id()))';
    default:
      throw new TypeError(`Unsupported thread intrinsic: ${operation}`);
  }
}
