import { emitThrow } from "./emit-exceptions.js";
import { borrowHandle, eraseHandle } from "./opaque-handle.js";

const strings = (items) => `std::rc::Rc::new(${items}.collect::<Vec<_>>())`;
const captures = strings("capture.iter().map(|part| std::rc::Rc::<str>::from(part.map_or(\"\", |item| item.as_str())))");
const borrowRegex = `let regex = ${borrowHandle("regex", "jayess_regex::Regex", "regex")};`;

function create(pattern, flags = 'std::rc::Rc::<str>::from("")') {
  const invalid = emitThrow('"regex.create: expected unique flags i, m, or s"');
  return `{
    let pattern = ${pattern}; let flags = ${flags};
    let mut seen = 0;
    for flag in flags.bytes() {
      let bit = match flag { b'i' => 1, b'm' => 2, b's' => 4, _ => { ${invalid} } };
      if seen & bit != 0 { ${invalid} }
      seen |= bit;
    }
    let regex = jayess_regex::RegexBuilder::new(&pattern)
      .case_insensitive(seen & 1 != 0).multi_line(seen & 2 != 0).dot_matches_new_line(seen & 4 != 0)
      .build().unwrap_or_else(|error| { ${emitThrow('format!("regex.create: {}", error)')} });
    ${eraseHandle("regex")}
  }`;
}

export function emitRegexReplacement(operation, args, stringOrder = false) {
  const [first, second, replacement] = args;
  const bindings = stringOrder ? `let text = ${first}; let regex = ${second};`
    : `let regex = ${first}; let text = ${second};`;
  const method = operation.endsWith("replaceFirst") ? "replace" : "replace_all";
  return `{ ${bindings} let replacement = ${replacement}; ${borrowRegex}
    std::rc::Rc::<str>::from(regex.${method}(&text, replacement.as_ref()).into_owned()) }`;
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
