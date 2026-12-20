import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { assign } from "jayess:object";

class Score { points = 0; }

class Box {
  current = new Score();
  store(value) { this.current = value; }
  read() { return this.current; }
}

function write(target, value) { target.points = value; }
function ignore(target, value) {}
function setField(record, key, value) { record[key] = value; }

function changeHandler(handlers) {
  handlers.apply = ignore;
  return 42;
}

async function finish(box, value) {
  write(box.read(), value);
  return box.current.points;
}

function main() {
  const score = new Score();
  const spare = new Score();
  const box = new Box();
  const alias = box;
  alias.store(score);
  const original = box.read();
  box.store(spare);

  const handlers = { apply: ignore };
  const handlersAlias = handlers;
  setField(handlersAlias, "apply", write);
  handlers.apply(original, changeHandler(handlersAlias));
  if (score.points !== 42 || spare.points !== 0) { return 1; }

  handlers.apply(spare, "ignored");
  handlers.apply = write;
  assign(handlersAlias, { apply: ignore });
  handlers.apply(spare, "ignored after object.assign");

  const pending = { task: null };
  pending.task = finish(alias, 42);
  if (spare.points !== 0) { return 2; }
  const result = waitSync(pending.task);
  if (result !== 42 || spare.points !== 42) { return 3; }
  print(result);
  return result;
}
