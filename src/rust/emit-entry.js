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
import { asyncTaskRuntime } from "./async-task-runtime.js";
import { workerReadinessTypes } from "./worker-readiness.js";
import { waitListenersRuntime } from "./wait-listeners.js";
import { taskReadinessTypes } from "./task-readiness.js";
import { localExceptionRuntime } from "./local-exception-runtime.js";
import { typedThrowRuntime, usesTypedThrowRuntime } from "./typed-throw-runtime.js";
import { emitLocalThrow } from "./emit-local-exception.js";
import { emitTypedThrow } from "./emit-typed-throw.js";

function emitStatements(statements, indent, functionBody, returnType, boundary = null) {
  const block = (body, at = indent) => emitBlockBody(body, at, null, returnType, boundary);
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
          emitStatements(statements, at, false, resultType, protectedBoundary);
        lines.push(statement.cleanup
          ? emitFinally(statement, indent, body, returnValue, transfer, returnType)
          : emitTry(statement, indent, body, returnValue, transfer));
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
          emitStatements: (body, at) => emitStatements(body, at, false, returnType, boundary),
        }));
        break;
      case "switch":
        lines.push(emitSwitch(statement, indent, { emitBlock: block, emitExpression }));
        break;
      case "forEach":
        lines.push(emitIteration(statement, indent, {
          emitExpression,
          emitStatements: (body, at) => emitStatements(body, at, false, returnType, boundary),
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

function emitBlockBody(body, indent, params = null, returnType, boundary = null) {
  const inner = indent + "    ";
  const cells = (params ?? []).filter((param) => param.binding.cell).map((param) => {
    const name = bindingName(param);
    return `${inner}let ${name} = ${newCell(name)};\n`;
  }).join("");
  return `\n${cells}${emitStatements(body, inner, params !== null, returnType, boundary)}${indent}}`;
}

function emitParams(types) {
  return types.map((type, index) => `_jayess_arg_${index}: ${rustType(type)}`).join(", ");
}

export function emitClosure(expression) {
  const captures = [];
  for (const [binding, identifier] of expression.captures) {
    const name = bindingName(identifier);
    if (binding.cell || isSharedType(binding.type)) captures.push(`let ${name} = ${name}.clone(); `);
  }
  const { parameters, result } = expression.type;
  const body = emitBlockBody(expression.body, "", [], result);
  const callable = `move |${emitParams(parameters)}| -> ${rustType(result)} {${body}`;
  return `{ ${captures.join("")}std::rc::Rc::new(${callable}) as ${rustType(expression.type)} }`;
}

export function emitFunction(fn) {
  const visibility = fn.rustPath.startsWith("crate::jayess_module_") ? "pub(crate) " : "";
  const params = emitParams(fn.argumentTypes);
  return `${visibility}fn ${fn.rustName}(${params}) -> ${rustType(fn.returnType)} {${emitBlockBody(fn.body, "", fn.params, fn.returnType)}`;
}

export function emitModuleFunctions(functions, initializer) {
  const items = [];
  for (const fn of functions) {
    items.push(emitFunction(fn));
    if (fn.asCallable) items.push(emitCallableAccessor(fn));
  }
  if (initializer) {
    items.push(`${emitStorage(initializer)}pub(crate) fn jayess_init_module() {${emitBlockBody(initializer.body, "")}`);
  }
  return items;
}

export function emitEntry(module, main, {
  modules = [], initializers = module.initializer ? ["jayess_init_module"] : [], support,
  moduleIterators, moduleTasks, moduleLocalThrows, moduleTypedThrows,
}) {
  const items = emitModuleFunctions(module.functions.flatMap((fn) => fn.variants), module.initializer);
  if (moduleIterators || items.some((item) => item.includes("crate::JayessIterator"))) items.push(iteratorRuntime);
  const needsTasks = support.selectsTasks || moduleTasks || items.some((item) => item.includes("crate::JayessTask"));
  if (needsTasks || support.hasCancellation) items.push(waitListenersRuntime);
  if (needsTasks) items.push(asyncTaskRuntime, workerReadinessTypes, taskReadinessTypes);
  const typedThrows = moduleTypedThrows || items.some(usesTypedThrowRuntime);
  if (typedThrows || moduleLocalThrows || items.some((item) => item.includes("crate::JayessLocalThrow"))) {
    items.push(localExceptionRuntime);
  }
  if (typedThrows) items.push(typedThrowRuntime);
  items.push(...support.items);
  if (initializers.length) items.push(emitInitialization(initializers));
  if (main) {
    items.push(emitMain(main, initializers.length > 0, support.exitStatus, typedThrows));
  }
  return [...modules.map((name) => `mod ${name};`), ...items].join("\n\n") + "\n";
}
