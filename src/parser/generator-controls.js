export function startsGeneratorLabel(cursor) {
  return cursor.current.kind === "identifier" && cursor.peek(1).text === ":";
}

export function readGeneratorLabels(cursor, controls) {
  const names = new Set();
  while (startsGeneratorLabel(cursor)) {
    const label = cursor.identifier();
    cursor.expect(":");
    if (controls.labels?.has(label.name) || names.has(label.name)) {
      cursor.failAt(label.offset, `Duplicate generator label '${label.name}'`);
    }
    names.add(label.name);
  }
  return names;
}

export function nestedGeneratorControls(controls, token, names) {
  const loop = isGeneratorLoop(token);
  const scope = generatorLabelControls(controls, names, token.offset, loop);
  return { ...scope, loopTarget: loop ? token.offset : controls.loopTarget, breakTarget: token.offset };
}

export function generatorLabelControls(controls, names, offset, loop = false) {
  if (!names.size) return controls;
  const labels = new Map(controls.labels);
  for (const name of names) labels.set(name, { offset, loop });
  return { ...controls, labels };
}

export function parseGeneratorTransfer(cursor, token, controls) {
  const breaking = token.text === "break";
  cursor.advance();
  let target = breaking ? controls.breakTarget : controls.loopTarget;
  if (cursor.current.kind === "identifier" && !cursor.lineBreakBetween(token, cursor.current)) {
    const { name, offset } = cursor.identifier();
    const label = controls.labels?.get(name);
    if (!label) cursor.failAt(offset, `Unknown generator label '${name}'`);
    if (!breaking && !label.loop) cursor.failAt(offset, `Generator continue label '${name}' must target a loop`);
    target = label.offset;
  }
  if (target === undefined) cursor.failAt(token.offset, breaking
    ? "Generator loop transfer requires an enclosing loop or switch"
    : "Generator loop transfer requires an enclosing loop");
  cursor.expect(";");
  return { kind: "generatorTransfer", offset: token.offset, target, breaking };
}
const loops = new Set(["while", "do", "for"]);

export function isGeneratorLoop(token) {
  return loops.has(token.text);
}

