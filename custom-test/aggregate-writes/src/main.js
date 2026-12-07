import { print } from "jayess:console";

var evaluations = 0;

function locate() {
  evaluations = evaluations * 10 + 1;
  return 1;
}

function value() {
  evaluations = evaluations * 10 + 2;
  return 20;
}

function main() {
  const array = [0, 0];
  const alias = array;
  const object = { left: 0, right: 0 };
  const key = "right";
  array[locate()] = value();
  ({ next: object[key], extra: alias[0] } = { next: 21, extra: 1 });
  if (evaluations === 12) {
    const result = alias[0] + alias[1] + object.right;
    print(result);
    return result;
  }
  return 0;
}
