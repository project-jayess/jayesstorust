import * as window from "jayess:window";
import { print } from "jayess:console";

function countClose(batch) {
  var count = 0;
  for (const event of batch) {
    if (event.type === "close") { count++; }
  }
  return count;
}

function main() {
  const view = window.create({ title: "Jayess event batch", width: 200, height: 100 });
  window.requestClose(view);
  window.requestClose(view);
  window.close(view);
  const events = window.pollEvents(view);
  const empty = window.pollEvents(view);
  if (!events || !!empty || countClose(events) !== 1 || countClose(events) !== 1 || countClose(empty) !== 0) { return 1; }
  print("Window event batch passed");
  return 42;
}
