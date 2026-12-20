import { join, push } from "jayess:array";
import { at } from "./cursor.js";
import { transferStack } from "./transfer-scope.js";
import { controlBoundaries } from "./control-boundary.js";
import { bindParameters } from "./emit-parameters.js";
import { openCapture, closeCapture } from "./capture-scope.js";
import { captureValues } from "./emit-captures.js";
import { addShape, expressionShape, rememberBodyStep, shapeBinding, shapeIds, unionShape } from "./shape-plan.js";
import { nextBodyBlock } from "./body-shape-steps.js";
import { retainedExpression } from "./expression-ownership.js";

export function emitCallableBody(state, parameters, asynchronous, read, readBlock, expressionBody, generating, target = "") {
  const outerAsync = state.asynchronous;
  const outerGenerator = state.generating;
  const returnMode = state.returnMode;
  const targets = state.targets;
  const boundaries = state.boundaries;
  const outerFunction = state.shapeFunction;
  const outerReturns = state.returnShapes;
  const outerReturnDepth = state.returnDepth;
  const outerExit = state.directExit;
  const outerChecks = state.bodyChecks;
  const outerBlock = state.bodyBlock;
  const outerEffects = state.expressionEffects;
  state.asynchronous = false;
  state.generating = false;
  state.returnMode = "";
  state.targets = transferStack();
  state.boundaries = controlBoundaries();
  state.shapeFunction = target;
  state.returnShapes = shapeIds();
  state.directExit = false;
  state.bodyChecks = false;
  state.expressionEffects = 0;
  state.bodyBlock = target !== "" && !generating ? nextBodyBlock(state.shapes) : -1;
  const setup = bindParameters(state, parameters, read);
  const setupEffects = state.expressionEffects !== 0;

  state.asynchronous = asynchronous;
  state.generating = generating;
  if (asynchronous || generating) { openCapture(state); }
  state.returnDepth = state.depth + 1;
  var body = "";
  if (expressionBody && !at(state.syntax, "{")) {
    const mark = state.suspensions;
    const result = read();
    state.bodyChecks = !generating && target !== "";
    const shape = expressionShape(state.shapes, result);
    rememberBodyStep(state, "return", shape);
    push(state.returnShapes, shape);
    state.directExit = true;
    body = retainedExpression(state, mark, result.code);
  } else {
    body = join([readBlock(), "V::Null"], "");
  }
  if (target !== "") {
    if (!state.directExit) { push(state.returnShapes, addShape(state.shapes, "value", "null")); }
    const kind = generating ? (asynchronous ? "asyncIterator" : "iterator") : asynchronous ? "task" : "";
    shapeBinding(state.shapes, target, unionShape(state.shapes, state.returnShapes), kind, state.bodyBlock, setupEffects);
  }
  if (asynchronous || generating) {
    const captures = captureValues(closeCapture(state));
    body = generating
      ? join(["runtime::generator(", captures, asynchronous ? ", true" : ", false",
        ", move |jayess_yield| async move {\n", body, "\n})"], "")
      : join(["V::task(", captures, ", async move {\n", body, "\n})"], "");
  }
  state.asynchronous = outerAsync;
  state.generating = outerGenerator;
  state.returnMode = returnMode;
  state.targets = targets;
  state.boundaries = boundaries;
  state.shapeFunction = outerFunction;
  state.returnShapes = outerReturns;
  state.returnDepth = outerReturnDepth;
  state.directExit = outerExit;
  state.bodyChecks = outerChecks;
  state.bodyBlock = outerBlock;
  state.expressionEffects = outerEffects;
  return join(["runtime::scoped_call(|| {\n", setup, body, "\n})"], "");
}
