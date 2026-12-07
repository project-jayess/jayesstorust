import * as window from "jayess:window";
import { print } from "jayess:console";

function reportClose(event) {
  if (event.type === "close") { print(event.type); }
}

function main() {
  const view = window.create({ title: "Jayess event dispatch", width: 200, height: 100 });
  window.requestClose(view);
  var seen = 0;
  const events = window.dispatchEvents(view, (event) => {
    if (event.type === "close" && window.shouldClose(view)) { seen++; }
  });
  var closes = 0;
  for (const event of events) {
    if (event.type === "close") { closes++; }
  }
  window.close(view);
  if (seen !== 1 || closes !== 1 || window.pollEvent(view) !== null) { return 1; }
  const second = window.create({ title: "Typed named callback", width: 200, height: 100 });
  window.requestClose(second);
  const dispatched = window.dispatchEvents(second, reportClose);
  window.close(second);
  if (!dispatched) { return 2; }
  print("Window event dispatch passed");
  return 42;
}
