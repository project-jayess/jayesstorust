import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { isMarkup } from "jayess:xml";

function fragment(value) {
  return <item>{value}</item>;
}

function* finish(value) {
  yield 1;
  return value;
}

function main() {
  const markup = fragment(42);
  const equivalent = fragment(42);
  const text = "<item>42</item>";
  const registry = map.fromEntries([[markup, "answer"], ["fragment", markup], [text, "plain"]]);
  if (map.get(registry, equivalent) !== "answer" || map.get(registry, text) !== "plain") { return 1; }
  const saved = map.get(registry, "fragment");
  if (!isMarkup(saved) || saved !== markup || isMarkup(text)) { return 2; }
  const members = set.fromValues([markup, equivalent, text]);
  if (set.size(members) !== 2 || !set.deleteValue(members, saved) || !set.has(members, text)) { return 3; }
  const iterator = finish(saved);
  next(iterator);
  next(iterator);
  const done = completion(iterator, equivalent);
  const plain = completion(iterator, text);
  if (!done.done || done.value !== markup || plain.value !== null) { return 4; }
  print(42);
  return 42;
}
