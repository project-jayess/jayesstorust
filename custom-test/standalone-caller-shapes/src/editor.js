export class Score {
  points = 42;
  label = "";
}

class Editor {
  write(target, key, value) { target[key] = value; }
  inspect(target, key, value) { return target[key]; }
}

export function select(selected) {
  const editor = new Editor();
  return editor[selected];
}

export function conditionalWrite(target, value, enabled) {
  if (enabled) { target.points = value; }
}
