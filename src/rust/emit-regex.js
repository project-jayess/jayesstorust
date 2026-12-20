import { emitThrow } from "./emit-exceptions.js";
import { borrowHandle, eraseHandle } from "./opaque-handle.js";
import { regexBuilder, regexReplacement } from "./regex-runtime.js";

const strings = (items) => `std::rc::Rc::new(${items}.collect::<Vec<_>>())`;
const captures = strings("capture.iter().map(|part| std::rc::Rc::<str>::from(part.map_or(\"\", |item| item.as_str())))");
const borrowRegex = `let regex = ${borrowHandle("regex", "jayess_regex::Regex", "regex")};`;

function create(pattern, flags = 'std::rc::Rc::<str>::from("")') {
  return `{
    ${regexBuilder}
    let pattern = ${pattern}; let flags = ${flags};
    let regex = build_regex(&pattern, &flags).unwrap_or_else(|error| { ${emitThrow("error")} });
    ${eraseHandle("regex")}
  }`;
}

export function emitRegexReplacement(operation, args, stringOrder = false) {
  const [first, second, replacement] = args;
  const bindings = stringOrder ? `let text = ${first}; let regex = ${second};`
    : `let regex = ${first}; let text = ${second};`;
  return `{ ${regexReplacement} ${bindings} let replacement = ${replacement}; ${borrowRegex}
    std::rc::Rc::<str>::from(replace_regex(regex, &text, &replacement, ${operation.endsWith("replaceFirst")})) }`;
}

export function emitRegex(operation, args) {
  const [first, second] = args;
  if (operation === "regex.create") return create(first, second);
  if (operation === "regex.replaceFirst" || operation === "regex.replaceAll") return emitRegexReplacement(operation, args);
  const bindings = `let regex = ${first}; let text = ${second};`;
  const body = {
    "regex.test": "regex.is_match(&text)",
    "regex.exec": `regex.captures(&text).map(|capture| ${captures})`,
    "regex.split": strings("regex.split(&text).map(std::rc::Rc::<str>::from)"),
    "regex.matchAll": strings(`regex.captures_iter(&text).map(|capture| ${captures})`),
  }[operation];
  if (!body) throw new TypeError(`Unsupported regex intrinsic: ${operation}`);
  return `{ ${bindings} ${borrowRegex} ${body} }`;
}
