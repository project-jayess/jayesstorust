import { bindingName, emitCondition, emitExpression, readBinding } from "./emit-expression.js";
import { rustType } from "./value-types.js";
import { isSharedType } from "../semantic/value-types.js";
import { emitInitialization, emitStorage, writeStatic } from "./emit-module-state.js";
import { emitAssignment } from "./emit-assignment.js";
import { emitPattern, newCell } from "./emit-pattern.js";
import { convertValue } from "./emit-union.js";
import { emitCallableAccessor } from "./emit-callable.js";
import { emitLoop, emitSwitch } from "./emit-control-flow.js";
import { emitIteration } from "./emit-iteration.js";
import { emitGeneratorReturn, emitGeneratorTransfer } from "./emit-generator-transfer.js";
import { emitFinally, emitMain, emitThrow, emitTry } from "./emit-exceptions.js";
import { iteratorRuntime } from "./iterator-runtime.js";
import { iteratorPayloadRuntime } from "./iterator-payload-runtime.js";
import { iteratorResumeRuntime } from "./iterator-resume.js";
import { asyncIteratorRuntime, usesAsyncIteratorRuntime } from "./async-iterator-runtime.js";
import { asyncIteratorPull } from "./async-iterator-pull.js";
import { emitAsyncIteratorFrame } from "./emit-async-iterator.js";
import { asyncTaskRuntime } from "./async-task-runtime.js";
import { workerReadinessRuntime, workerReadinessTypes } from "./worker-readiness.js";
import { waitListenersRuntime } from "./wait-listeners.js";
import { taskReadinessRuntime, taskReadinessTypes } from "./task-readiness.js";
import { scheduledReceiveRuntime } from "./scheduled-receive.js";
import { localTaskRuntime, usesLocalTaskRuntime } from "./local-task-runtime.js";
import { localCancellationEvent, localSchedulerRuntime } from "./local-scheduler.js";
import { localExceptionRuntime } from "./local-exception-runtime.js";
import { typedThrowRuntime, usesTypedThrowRuntime } from "./typed-throw-runtime.js";
import { emitLocalThrow } from "./emit-local-exception.js";
import { emitTypedThrow } from "./emit-typed-throw.js";

function emitStatements(statements, indent, functionBody, returnType, boundary, asynchronous) {
  const block = (body, at = indent) => emitBlockBody(body, at, null, returnType, boundary, asynchronous);
  const returnValue = boundary?.returnValue ?? ((value) => `return ${value};`);
  const transfer = boundary?.transfer ?? ((target) => `${target.keyword} ${target.label};`);
  const lines = [];
  for (const statement of statements) {
    switch (statement.kind) {
      case "generatorTransfer":
        lines.push(emitGeneratorTransfer(statement));
        break;
      case "generatorReturn":
        lines.push(emitGeneratorReturn(emitExpression(statement.value, false), statement.value.type));
        break;
      case "block":
        lines.push(`{${block(statement.body)}`);
        break;
      case "throw": {
        const value = emitExpression(statement.value, false);
        const { type } = statement.value;
        if (statement.localThrow) lines.push(emitLocalThrow(value, type, statement.localThrow.type));
        else if (statement.escapingThrow) lines.push(`${emitTypedThrow(value, type)};`);
        else lines.push(emitThrow(value));
        break;
      }
      case "try": {
        const body = (statements, at, protectedBoundary = boundary, resultType = returnType) =>
          emitStatements(statements, at, false, resultType, protectedBoundary, asynchronous);
        lines.push(statement.cleanup
          ? emitFinally(statement, indent, body, returnValue, transfer, returnType, asynchronous)
          : emitTry(statement, indent, body, returnValue, transfer, asynchronous));
        break;
      }
      case "if": {
        const condition = emitCondition(statement.condition);
        const yes = block(statement.consequent);
        const no = statement.alternate === null ? "" : ` else {${block(statement.alternate)}`;
        lines.push(`if ${condition} {${yes}${no}`);
        break;
      }
      case "while":
      case "for":
      case "doWhile":
        lines.push(emitLoop(statement, indent, {
          emitBlock: block, emitCondition,
          emitStatements: (body, at) => emitStatements(body, at, false, returnType, boundary, asynchronous),
        }));
        break;
      case "switch":
        lines.push(emitSwitch(statement, indent, { emitBlock: block, emitExpression }));
        break;
      case "forEach":
        lines.push(emitIteration(statement, indent, {
          emitExpression,
          emitStatements: (body, at) => emitStatements(body, at, false, returnType, boundary, asynchronous),
        }));
        break;
      case "break":
      case "continue":
        lines.push(transfer(statement.transfer));
        break;
      case "expression":
        lines.push(`${emitExpression(statement.value, false)};`);
        break;
      case "return": {
        const { value } = statement;
        const raw = value.kind === "identifier" && !value.functionValue ? readBinding(value, !boundary) : emitExpression(value, false);
        const result = convertValue(raw, value.type, returnType);
        lines.push(functionBody ? result : returnValue(result));
        break;
      }
      case "declaration": {
        const { binding } = statement.target;
        const { cell, reassigned } = binding;
        const modifier = reassigned && !cell ? "mut " : "";
        const value = convertValue(emitExpression(statement.value, false), statement.target.initializerType, binding.type);
        lines.push(binding.staticName ? writeStatic(binding, value, true)
          : `let ${modifier}${bindingName(statement.target)} = ${cell ? newCell(value) : value};`);
        break;
      }
      case "destructure":
      case "patternAssignment":
        lines.push(emitPattern(statement.target, emitExpression(statement.value, false), {
          bindingName, emitExpression, assignment: statement.kind === "patternAssignment",
        }));
        break;
      case "assignment": {
        const value = emitExpression(statement.value, false);
        lines.push(emitAssignment(statement.target, value, { bindingName, emitExpression }));
        break;
      }
    }
    if (statement.endsBlock) break;
  }
  return lines.map((line) => `${indent}${line}\n`).join("");
}

function emitBlockBody(body, indent, params = null, returnType, boundary = null, asynchronous = false) {
  const inner = indent + "    ";
  const cells = (params ?? []).filter((param) => param.binding.cell).map((param) => {
    const name = bindingName(param);
    return `${inner}let ${name} = ${newCell(name)};\n`;
  }).join("");
  return `\n${cells}${emitStatements(body, inner, params !== null, returnType, boundary, asynchronous)}${indent}}`;
}

function emitParams(types) {
  return types.map((type, index) => `_jayess_arg_${index}: ${rustType(type)}`).join(", ");
}

function cloneCaptures(captures) {
  const copies = [];
  for (const [binding, identifier] of captures) {
    const name = bindingName(identifier);
    if (binding.cell || isSharedType(binding.type)) copies.push(`let ${name} = ${name}.clone(); `);
  }
  return copies.join("");
}

export function emitAsyncBody(expression) {
  const { result } = expression.type;
  const body = emitBlockBody(expression.body, "", [], result, null, true);
  const future = expression.asyncGenerator ? emitAsyncIteratorFrame(body, expression.yieldType, result)
    : `crate::jayess_local_task(async move {${body})`;
  return `{ ${cloneCaptures(expression.captures)}${future} }`;
}

export function emitClosure(expression) {
  const { parameters, result } = expression.type;
  const body = emitBlockBody(expression.body, "", [], result);
  const callable = `move |${emitParams(parameters)}| -> ${rustType(result)} {${body}`;
  return `{ ${cloneCaptures(expression.captures)}std::rc::Rc::new(${callable}) as ${rustType(expression.type)} }`;
}

export function emitFunction(fn) {
  const visibility = fn.rustPath.startsWith("crate::jayess_module_") ? "pub(crate) " : "";
  const params = emitParams(fn.argumentTypes);
  return `${visibility}fn ${fn.rustName}(${params}) -> ${rustType(fn.returnType)} {${emitBlockBody(fn.body, "", fn.params, fn.returnType)}`;
}

export function emitModuleFunctions(functions, initializer) {
  const items = [];
  for (const fn of functions) {
    if (fn.analysisOnly) continue;
    items.push(emitFunction(fn));
    if (fn.asCallable) items.push(emitCallableAccessor(fn));
  }
  if (initializer) {
    const body = emitBlockBody(initializer.body, "", null, undefined, null, initializer.awaits);
    const initialize = initializer.awaits ? `{ crate::jayess_run_local(Box::pin(async {${body})); }` : `{${body}`;
    items.push(`${emitStorage(initializer)}pub(crate) fn jayess_init_module() ${initialize}`);
  }
  return items;
}

export function emitEntry(module, main, {
  modules = [], initializers = module.initializer ? ["jayess_init_module"] : [], support,
  moduleIterators, moduleAsyncIterators, moduleTasks, moduleLocalTasks, moduleLocalThrows, moduleTypedThrows,
}) {
  const items = emitModuleFunctions(module.functions.flatMap((fn) => fn.variants), module.initializer);
  const iterators = moduleIterators || items.some((item) => item.includes("crate::JayessIterator"));
  const asyncIterators = moduleAsyncIterators || items.some(usesAsyncIteratorRuntime);
  if (iterators || asyncIterators) items.push(iteratorPayloadRuntime);
  if (iterators) items.push(iteratorRuntime, iteratorResumeRuntime);
  if (asyncIterators) items.push(asyncIteratorRuntime, asyncIteratorPull);
  const localTasks = asyncIterators || module.initializer?.awaits || moduleLocalTasks || support.localTasks || items.some(usesLocalTaskRuntime);
  const needsTasks = localTasks || support.selectsTasks || moduleTasks || items.some((item) => item.includes("crate::JayessTask"));
  if (needsTasks || support.hasCancellation) items.push(waitListenersRuntime);
  if (needsTasks) items.push(asyncTaskRuntime, workerReadinessTypes, taskReadinessTypes);
  if (localTasks) {
    if (!support.selectsTasks) items.push(workerReadinessRuntime, taskReadinessRuntime, scheduledReceiveRuntime(support.timerQueue));
    items.push(localTaskRuntime, localSchedulerRuntime(support.timerQueue));
    if (support.hasCancellation) items.push(localCancellationEvent);
  }
  const typedThrows = moduleTypedThrows || items.some(usesTypedThrowRuntime);
  if (typedThrows || moduleLocalThrows || items.some((item) => item.includes("crate::JayessLocalThrow"))) {
    items.push(localExceptionRuntime);
  }
  if (typedThrows) items.push(typedThrowRuntime);
  items.push(...support.items);
  if (initializers.length) items.push(emitInitialization(initializers));
  if (main) {
    items.push(emitMain(main, initializers.length > 0, support.exitStatus, typedThrows, {
      browser: modules.includes("jayess_browser_window"), cef: modules.includes("jayess_cef"),
    }));
  }
  return [...modules.map((name) => `mod ${name};`), ...items].join("\n\n") + "\n";
}
