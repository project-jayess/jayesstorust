export var advance = (value) => ({ score: value + 1, label: "first" });

export function change() {
  advance = (value) => ({ score: value + 1, label: "ready" });
}
