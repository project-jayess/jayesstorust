import { sameType } from "./value-types.js";
import { widensScalarFields } from "./recursive-scalar-widening.js";

const maxOtherRechecks = 8;
const unstableResult = "Recursive return inference requires a stable result type; establish a matching base-case return";
export const missingRecursiveResult = "Cannot infer a recursive return without a non-recursive return path";

class ProvisionalDiagnostic {
  constructor(report) { this.report = report; }
}

export function resolveRecursiveSignatures(check, fail, name) {
  // Keep only the final check's variants and lowering annotations.
  const assumptions = new Map();
  const erasedCursorArguments = new Set();
  let otherRechecks = 0;
  while (true) {
    const pass = new SignaturePass(assumptions, erasedCursorArguments);
    const variant = pass.check(() => check(pass));
    const changes = pass.updateAssumptions() ?? pass.restoreStaticEvidence();
    if (!changes && !pass.retryCursorArguments) {
      pass.finish(check);
      return variant;
    }
    pass.discardVariants();
    if (pass.retryCursorArguments) continue;
    if (!changes.widening && ++otherRechecks > maxOtherRechecks) {
      fail(name, changes.result ? unstableResult : "Recursive typed throws require a stable payload type");
    }
  }
}

class SignaturePass {
  entries = new Map();
  recursive = new Set();
  needsResult = new Set();
  callables = new Set();

  constructor(assumptions, erasedCursorArguments, diagnosticOnly = false) {
    this.assumptions = assumptions;
    this.erasedCursorArguments = erasedCursorArguments;
    this.diagnosticOnly = diagnosticOnly;
  }

  eraseCursorArguments(declaration) {
    this.erasedCursorArguments.add(declaration);
    this.retryCursorArguments = true;
  }

  track(declaration, variant) {
    this.entries.set(variant, declaration);
  }

  backEdge(variant) {
    this.recursive.add(variant);
    return this.findAssumption(variant);
  }

  requireResult(variant, node, fail) {
    this.needsResult.add(variant);
    const type = this.findAssumption(variant)?.returnType;
    if (type === undefined && !this.diagnosticOnly) fail(node, missingRecursiveResult);
    return type ?? "number";
  }

  failWith(fail) {
    return (node, message) => {
      if (!this.recursive.size) fail(node, message);
      throw new ProvisionalDiagnostic(() => fail(node, message));
    };
  }

  check(run, fallback) {
    try {
      return run();
    } catch (error) {
      if (!(error instanceof ProvisionalDiagnostic)) throw error;
      // A later path can supply the type needed by a provisional call or catch.
      this.diagnostic ??= error;
      return fallback;
    }
  }

  findAssumption(variant) {
    const entries = this.assumptions.get(this.entries.get(variant));
    return entries?.find(({ args, variadic, cursorKey, analysisOnly }) => analysisOnly === variant.analysisOnly && cursorKey === variant.cursorKey &&
      variadic?.minimum === variant.variadic?.minimum &&
      args.length === variant.argumentTypes.length &&
      args.every((type, index) => sameType(type, variant.argumentTypes[index])));
  }

  updateAssumptions() {
    let changes;
    for (const variant of this.recursive) {
      const previous = this.findAssumption(variant);
      const throws = variant.returnType === undefined ? variant.throws ?? previous?.throws : variant.throws;
      const rejection = observedRejection(variant, previous);
      const changedThrow = !sameType(throws, previous?.throws);
      const changedRejection = !sameType(rejection, previous?.rejection);
      const changedEffect = changedThrow || changedRejection;
      let returnType = previous?.returnType;
      // A first throw summary lets catches supply independent result evidence on the next pass.
      if (this.needsResult.has(variant) && (!changedEffect || returnType !== undefined)) {
        returnType = variant.returnType ?? returnType ?? variant.inferRecursiveSeed();
      }
      const changedReturn = !sameType(returnType, previous?.returnType);
      if (!changedEffect && !changedReturn) continue;
      changes ??= { result: false, widening: true };
      changes.result ||= !sameRecursiveResult(returnType, previous?.returnType);
      changes.widening &&= !changedEffect && widensScalarFields(previous?.returnType, returnType);
      if (previous) Object.assign(previous, { throws, rejection, returnType });
      else {
        const declaration = this.entries.get(variant);
        const entries = this.assumptions.get(declaration) ?? [];
        entries.push({ args: variant.argumentTypes, variadic: variant.variadic, cursorKey: variant.cursorKey,
          analysisOnly: variant.analysisOnly, throws, rejection, returnType });
        this.assumptions.set(declaration, entries);
      }
    }
    return changes;
  }

  restoreStaticEvidence() {
    if (!this.diagnostic) return undefined;
    let changes;
    for (const variant of this.needsResult) {
      const previous = this.findAssumption(variant);
      if (!previous || previous.replayedSeed) continue;
      const seed = variant.inferRecursiveSeed();
      previous.replayedSeed = true;
      if (seed === undefined || sameType(seed, previous.returnType)) continue;
      previous.returnType = seed;
      changes = { result: true, widening: false };
    }
    return changes;
  }

  finish(check) {
    if (this.diagnostic) {
      // Give an invalid use the same operand diagnostic it had under numeric fallback.
      // This pass cannot supply a return signature or emit code.
      if ([...this.needsResult].some((variant) => this.findAssumption(variant)?.returnType === undefined)) {
        this.discardVariants();
        const probe = new SignaturePass(this.assumptions, this.erasedCursorArguments, true);
        probe.check(() => check(probe));
        if (probe.diagnostic) probe.diagnostic.report();
      }
      this.diagnostic.report();
    }
    for (const variant of this.entries.keys()) delete variant.inferRecursiveSeed;
    for (const callable of this.callables) callable.asCallable = true;
  }

  discardVariants() {
    for (const declaration of [...this.entries.values()].reverse()) declaration.variants.pop();
  }
}

function observedRejection(variant, previous) {
  if (variant.returnType !== undefined) return variant.returnType.rejection;
  // A named async body's effect can be known before it has a successful result.
  const task = variant.body.at(-1)?.value;
  const rejection = task?.kind === "asyncTask" ? task.closure.rejection : undefined;
  return rejection ?? previous?.rejection;
}

function sameRecursiveResult(actual, assumed) {
  if (actual?.kind === "asyncTask" && assumed?.kind === "asyncTask") {
    return sameType(actual.result, assumed.result);
  }
  return sameType(actual, assumed);
}
