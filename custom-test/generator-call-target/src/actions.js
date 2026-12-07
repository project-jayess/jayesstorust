export var add = (left, right) => left + right;

export function change() {
  add = (left, right) => left + right + 100;
  return "argument";
}
