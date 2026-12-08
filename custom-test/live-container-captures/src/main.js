import * as array from "jayess:array";
import * as object from "jayess:object";
import { print } from "jayess:console";

function build() {
  const jobs = array.mutable([() => 0]);
  const state = { jobs };
  const run = () => array.get(state.jobs, 0)?.() ?? 0;
  const handlers = object.mutable({ run, fallback: () => 0 });
  return { jobs, handlers, run };
}

function main() {
  const bundle = build();
  if (bundle.run() !== 0) { return 1; }

  const fallback = () => 42;
  array.resize(bundle.jobs, 0, fallback);
  array.push(bundle.jobs, fallback);
  object.assign(bundle.handlers, { fallback });

  const saved = object.get(bundle.handlers, "run");
  if (saved !== bundle.run || saved?.() !== 42) { return 2; }
  if (object.get(bundle.handlers, "fallback") !== fallback) { return 3; }

  const dispatch = () => object.get(bundle.handlers, "run")?.() ?? 0;
  const dispatchers = array.mutable([dispatch, fallback]);
  array.push(dispatchers, fallback);
  const result = array.get(dispatchers, 0)?.() ?? 0;
  print(result);
  return result;
}
