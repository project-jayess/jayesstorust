import { joinTypes, sameType, valueAlternatives } from "./value-types.js";

// Undefined means the result depends on the value, even when its type is known.
const numericValue = (type) => type === "number" ? undefined : false;
const examplePredicates = new Set(["object.isDictionary", "array.isSequence"]);

const predicates = new Map([
  ["bytes.isBytes", (type) => type === "bytes"],
  ["regex.isRegex", (type) => type === "regexHandle"],
  ["crypto.isHash", (type) => type === "hashHandle"],
  ["kv.isStore", (type) => type === "kvHandle"],
  ["image.isAnimation", (type) => type === "skiaAnimation"],
  ["canvas.isScene", (type) => type === "skiaScene"],
  ["date.isDate", (type) => type === "dateHandle"],
  ["watch.isWatcher", (type) => type === "watchHandle"],
  ["stream.isFileReader", (type) => type === "fileReadStream"],
  ["stream.isFileWriter", (type) => type === "fileWriteStream"],
  ["stream.isSubprocessReader", (type) => type === "subprocessStream"],
  ["subprocess.isProcessHandle", (type) => type === "processHandle"],
  ["net.isSocket", (type) => type === "tcpSocket"],
  ["net.isPollingListener", (type) => type === "tcpListener"],
  ["cancellation.isCancellationToken", (type) => type === "cancellationToken"],
  ["timers.isTimerToken", (type) => type === "timerToken"],
  ["async.isAsync", (type) => type?.kind === "asyncTask"],
  ["set.isSet", (type) => type === "setHandle"],
  ["map.isMap", (type) => type === "mapHandle"],
  ["json.isJsonValue", (type) => type === "jsonValue"],
  ["xml.isMarkup", (type) => type === "markup" || type === "interactiveMarkup"],
  ["validate.isSchema", (type) => type === "validationSchema"],
  ["array.isArray", (type) => type?.kind === "array" || type?.kind === "vector"],
  ["object.isStringDictionary", (type) => type?.kind === "dictionary" && type.element === "string"],
  ["number.isFinite", numericValue],
  ["number.isInteger", numericValue],
]);

export function typePredicate(intrinsic, types) {
  if (examplePredicates.has(intrinsic)) return (type) => sameType(type, types[1]);
  return predicates.get(intrinsic);
}

export function predicateRefinement(call, truth) {
  if (call.kind !== "call") return undefined;
  const matches = typePredicate(call.target?.intrinsic, call.args.map(({ type }) => type));
  const argument = call.args[0];
  if (!matches || argument.kind !== "identifier" || argument.member || !argument.binding?.type) return undefined;
  const original = argument.type;
  const remaining = valueAlternatives(original).filter((type) => {
    const outcome = matches(type);
    return outcome === undefined || outcome === truth;
  });
  if (remaining.length) {
    const type = joinTypes(remaining);
    if (!sameType(type, original)) return { argument, type };
  }
}
