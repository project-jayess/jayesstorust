import { join, length, mutable, pop, push } from "jayess:array";
import { edgeError } from "./module-graph.js";

function slot() {
  return { name: "", kind: "", valueKind: "", declaring: "", hidden: false, classSide: false,
    computed: false, certain: false, offset: 0 };
}

export function classLayout(target = "", base = "") {
  const slots = mutable([slot()]);
  pop(slots);
  return { target, base, slots };
}

export function classLayouts() {
  const layouts = mutable([classLayout()]);
  pop(layouts);
  return layouts;
}

export function findClassLayout(layouts, target) {
  for (const layout of layouts) {
    if (layout.target === target) { return layout; }
  }
  return classLayout();
}

function declaredSlot(layout, name, classSide, hidden) {
  for (const entry of layout.slots) {
    if (entry.name === name && entry.hidden === hidden && entry.classSide === classSide) { return entry; }
  }
  return slot();
}

function inheritedSlot(layouts, target, name, classSide) {
  var current = target;
  while (current !== "") {
    const layout = findClassLayout(layouts, current);
    const entry = declaredSlot(layout, name, classSide, false);
    if (entry.kind !== "") { return entry; }
    current = layout.base;
  }
  return slot();
}

export function reserveClassSlot(layouts, layout, module, member, name, hidden, certain) {
  for (const prior of layout.slots) {
    if (prior.name === name && prior.hidden === hidden && (hidden || prior.classSide === member.classSide)) {
      edgeError(module, member.offset, join(["Duplicate class member '", name, "'"], ""));
    }
  }
  const computed = member.computed >= 0;
  if (!hidden) {
    const inherited = inheritedSlot(layouts, layout.base, name, member.classSide);
    if (inherited.kind !== "" && (computed || inherited.computed)) {
      edgeError(module, member.offset, join(["Computed class name '", name, "' overlaps an inherited member"], ""));
    }
  }
  push(layout.slots, { name, kind: member.kind, valueKind: "", declaring: layout.target, hidden, classSide: member.classSide,
    computed, certain, offset: member.offset });
}

export function setClassFieldKind(layouts, layout, offset, incoming) {
  var kind = incoming;
  var changed = false;
  for (const entry of layout.slots) {
    if (entry.offset !== offset) { continue; }
    if (!entry.hidden && !entry.classSide) {
      const inherited = inheritedSlot(layouts, layout.base, entry.name, false);
      if (inherited.kind === "field" && inherited.valueKind !== "") {
        if (kind !== "" && inherited.valueKind !== kind) {
          return { kind, changed, conflict: entry.name };
        }
        kind = inherited.valueKind;
      }
    }
    if (kind !== "" && entry.valueKind !== kind) {
      entry.valueKind = kind;
      changed = true;
    }
  }
  return { kind, changed, conflict: "" };
}

export function inheritedFieldMessage(name) {
  return join(["An inherited field '", name, "' must retain its type"], "");
}

export function inferClassField(layouts, layout, module, member, valueKind) {
  const field = setClassFieldKind(layouts, layout, member.offset, valueKind);
  if (field.conflict !== "") { edgeError(module, member.offset, inheritedFieldMessage(field.conflict)); }
}

export function classMemberKind(layouts, target, classSide, privateOwner, names) {
  if (length(names) === 0 || target === "") { return ""; }
  var kind = "";
  for (const name of names) {
    const entry = classMemberSlot(layouts, target, classSide, privateOwner, name);
    const actual = entry.kind === "method" ? "function" : entry.valueKind;
    if (!entry.certain || actual === "" || (kind !== "" && kind !== actual)) { return ""; }
    kind = actual;
  }
  return kind;
}

export function classMemberSlot(layouts, target, classSide, privateOwner, name) {
  if (privateOwner === "") { return inheritedSlot(layouts, target, name, classSide); }
  var concrete = target;
  while (concrete !== "") {
    const layout = findClassLayout(layouts, concrete);
    if (concrete === privateOwner) { return declaredSlot(layout, name, classSide, true); }
    if (classSide) { break; }
    concrete = layout.base;
  }
  return slot();
}
