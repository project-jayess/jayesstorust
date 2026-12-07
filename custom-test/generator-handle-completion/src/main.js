import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as json from "jayess:json";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* finish(value) {
  try {
    return value;
  } finally {
    yield 42;
  }
}

function main() {
  const source = map.create();
  const mapResult = finish(source);
  next(mapResult);
  map.set(source, "score", 42);
  next(mapResult);
  const mapState = completion(mapResult, map.create());
  const returnedMap = mapState.value;
  if (!mapState.done || returnedMap === null || returnedMap !== source || map.get(returnedMap, "score") !== 42) { return 1; }
  const mismatch = completion(mapResult, set.create());
  if (!mismatch.done || mismatch.value !== null) { return 2; }

  const values = set.fromValues([42]);
  const setResult = finish(values);
  next(setResult);
  next(setResult);
  const setState = completion(setResult, set.create());
  const returnedSet = setState.value;
  if (!setState.done || returnedSet === null || returnedSet !== values || !set.has(returnedSet, 42)) { return 3; }

  const document = json.parse("{\"score\":42}");
  const jsonResult = finish(document);
  next(jsonResult);
  next(jsonResult);
  const jsonState = completion(jsonResult, json.parse("null"));
  const returnedJson = jsonState.value;
  if (!jsonState.done || returnedJson === null || returnedJson !== document ||
      json.stringify(returnedJson) !== "{\"score\":42}") { return 4; }
  print(42);
  return 42;
}
