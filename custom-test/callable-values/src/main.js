import { print } from "jayess:console";

function message(code) {
  return code ? "ready" : null;
}

function apply(callback, code) {
  return callback(code);
}

function makeLabel(prefix) {
  return (code) => {
    return code ? prefix : false;
  };
}

function main() {
  const first = message;
  const alias = message;
  const label = makeLabel("ready");
  const unit = () => 1;
  const implicit = () => {};
  const bare = () => { return; };
  const multiply = (left, right) => left * right;
  if (first === alias && apply(first, 1) === apply(label, 1) && apply(label, 0) === false
      && implicit() === null && bare() === null) {
    const result = multiply(6, 7) + unit() - 1;
    print(result);
    return result;
  }
  return 0;
}
