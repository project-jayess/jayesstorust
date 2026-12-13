const handlers = new Set([
  "onClick", "onHover", "onChange", "onFocus", "onBlur", "onPress", "onSubmit", "onClipboard", "onFrame",
  "onDrag", "onKeyDown",
]);

export function isSceneHandler(key) {
  return handlers.has(key);
}

export function appendSceneAttribute(frame, element, key, offset, value, append, escapeXml) {
  if (isSceneHandler(key)) {
    const part = append(frame, { kind: "sceneListener", callback: value, offset }, "listener");
    part.handler = { key, offset };
    element.handlers.push(part.handler);
    return;
  }

  frame.literal += ` ${key}="`;
  if (typeof value === "string") {
    frame.literal += escapeXml(value).replaceAll("\r", "&#13;").replaceAll("\n", "&#10;").replaceAll("\t", "&#9;");
    if (key === "id") element.id = { value };
  } else {
    const part = append(frame, value, "attribute");
    if (key === "id") element.id = { part };
  }
  frame.literal += '"';
}

export function finishSceneAttributes({ id, handlers, offset }, fail) {
  if (!handlers.length) return;
  if (!id || id.value === "") fail("Elements with scene handler props require a nonempty id");
  if (id.part) id.part.targetId = offset;
  for (const handler of handlers) {
    handler.target = id.part ? { offset } : { value: id.value };
  }
}
