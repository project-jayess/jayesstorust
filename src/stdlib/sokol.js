import { gpuBuiltins } from "./gpu.js";
import { windowBuiltins } from "./window.js";

const windowAliases = [
  ["createWindow", "create"],
  ["showWindow", "show"],
  ["hideWindow", "hide"],
  ["closeWindow", "close"],
  ["windowShouldClose", "shouldClose"],
  ["requestWindowClose", "requestClose"],
  ["pollWindowEvents", "pollEvents"],
  ["addWindowEventListener", "addEventListener"],
  ["removeWindowEventListener", "removeEventListener"],
  ["runWindow", "run"],
  ["presentCanvas", "present"],
  ["requestCanvasRender", "requestRender"],
  ["windowWidth", "width"],
  ["windowHeight", "height"],
  ["setWindowTitle", "setTitle"],
];

export const sokolBuiltins = new Map([
  ...windowAliases.map(([name, operation]) => [name, windowBuiltins.get(operation)]),
  ...gpuBuiltins,
]);
