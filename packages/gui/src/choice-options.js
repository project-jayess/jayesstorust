import { get as optionAt, length, mutable, pop, push } from "jayess:array";
import { asString, get, items } from "jayess:json";
import { includes, toLower, trim } from "jayess:string";
import { parse } from "jayess:xml";

export function Option({ value = "", children = "", disabled = false }) {
  return <option value={value} disabled={disabled}>{children}</option>;
}

function text({ node }, key) {
  const field = get(node, key);
  return field === null ? null : asString(field);
}

export function choiceOptions({ children }) {
  const result = emptyChoices();
  const root = parse(<choices>{children}</choices>);
  const nodes = get(root, "children");
  if (nodes === null) { return result; }
  for (const node of items(nodes)) {
    const name = text({ node }, "name");
    if (name === null && trim(text({ node }, "text") ?? "") === "") { continue; }
    if (name !== "option") { throw "Select children must be Option elements"; }
    push(result, readOption({ node, index: length(result) }));
  }
  return result;
}

export function emptyChoices() {
  const result = mutable([{ index: 0, value: "", label: "", disabled: false }]);
  pop(result);
  return result;
}

function readOption({ node, index }) {
  const attributes = get(node, "attributes");
  const content = get(node, "children");
  if (attributes === null || content === null) { throw "Invalid Option element"; }
  const value = text({ node: attributes }, "value") ?? "";
  var label = "";
  for (const child of items(content)) {
    const part = text({ node: child }, "text");
    if (part === null) { throw "Option labels must be text"; }
    label = `${label}${part}`;
  }
  return { index, value, label: label === "" ? value : label, disabled: text({ node: attributes }, "disabled") === "true" };
}

export function optionId(menuId, index = 0) {
  return `${menuId}-${index}`;
}

export function selectedIndex({ options }, value) {
  for (const option of options) {
    if (option.value === value) { return option.index; }
  }
  return -1;
}

export function matchesChoice({ label }, query = "") {
  return query === "" || includes(toLower(label), query);
}

export function nextChoice({ options, query = "" }, index, direction) {
  for (var next = index + direction; next >= 0 && next < length(options); next = next + direction) {
    const option = optionAt(options, next);
    if (option !== null && !option.disabled && matchesChoice(option, query)) { return next; }
  }
  return -1;
}
