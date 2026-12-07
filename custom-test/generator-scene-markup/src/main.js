import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function mark(state, step, value) {
  state.trace = state.trace * 10 + step;
  return value;
}

function Prefix({ state }) {
  return <prefix>{mark(state, 5, "<start>")}</prefix>;
}

var Panel = ({ left, right } = { left: "", right: "" }) => <original>{left}{right}</original>;

function swap(state) {
  Panel = ({ left, right } = { left: "", right: "" }) => <replacement>{left}{right}</replacement>;
  return mark(state, 7, "component");
}

function* scene(state) {
  const first = <first label={mark(state, 1, "A & B")}
    width={(yield mark(state, 2, "attribute")) ?? 42}/>;
  const child = <child>{mark(state, 3, "<sample>")}{(yield "child") ?? mark(state, 4, " & done")}</child>;
  return <scene>{first}{child}<Prefix state={state}/><Panel
    left={mark(state, 6, "early")} right={(yield swap(state)) ?? mark(state, 8, "late")}/></scene>;
}

function main() {
  const state = { trace: 0 };
  const cursor = scene(state);
  if (state.trace !== 0) { return 1; }
  const attribute = next(cursor);
  if (attribute.done || attribute.value !== "attribute" || state.trace !== 12) { return 2; }
  const child = next(cursor);
  if (child.done || child.value !== "child" || state.trace !== 123) { return 3; }
  const component = next(cursor);
  if (component.done || component.value !== "component" || state.trace !== 1234567) { return 4; }
  const end = next(cursor);
  const result = completion(cursor, <empty/>);
  if (!end.done || result.value === null || state.trace !== 12345678) { return 5; }
  print(result.value);
  return 42;
}
