import { isNativeExportAggregate, nativeExportShape } from "./native-export-aggregate.js";
import { emitNativeHeader, nativeExportName } from "./emit-native-header.js";
import { nativeBufferSupport } from "./native-export-buffers.js";
import { nativeSequenceSupport } from "./native-export-sequence-support.js";
import { nativeExportStatus } from "./native-export-status.js";
import { nativeRelease } from "./native-export-release.js";
import { isNativeExportUnion } from "./native-export-union.js";
import { nativeIntegerParameter, nativeIntegerResult } from "./emit-native-integer.js";
import { canAssign } from "../semantic/value-types.js";
import { convertValue } from "./emit-union.js";

export function emitNativeExports(module, initialize, catchExportErrors = false) {
  if (!module.exportsByName.size) module.fail({ offset: 0 }, "A shared library requires at least one function export");
  const wrappers = [];
  const declarations = new Map();
  const signatures = [];
  const resultReleases = [];
  const declare = ({ declaration, declarations: nested }) => {
    for (const type of nested ?? (declaration ? [declaration] : [])) declarations.set(type.name, type);
  };
  for (const [name, signature] of module.nativeExports) {
    const { fn, parameters: integers, result, expectedReturn } = signature;
    const parameters = fn.argumentTypes.map((type, index) => integers[index]
      ? nativeIntegerParameter(integers[index], `arg_${index}`) : nativeExportShape(type, `arg_${index}`, name, index));
    parameters.forEach(declare);
    const inputs = parameters.map(({ input }) => input);
    const init = initialize ? "    jayess_initialize();\n" : "";
    const call = `${fn.rustPath}(${inputs.join(", ")})`;
    if (result && !canAssign(fn.returnType, result.valueType)) {
      module.fail(fn.name, `Export '${name}' requires a return type of ${result.optional ? "number or null" : "number"} for its integer ABI`);
    }
    if (!catchExportErrors && (result || integers.some((integer) => integer?.wide))) {
      module.fail(fn.name, `Export '${name}' requires catchExportErrors for checked integer conversion`);
    }
    if (expectedReturn && !canAssign(fn.returnType, expectedReturn)) {
      module.fail(fn.name, `Export '${name}' does not return the declared ABI type`);
    }
    const returned = expectedReturn ? convertValue(call, fn.returnType, expectedReturn) : call;
    const value = result ? nativeIntegerResult(result, call, fn.returnType)
      : nativeExportShape(expectedReturn ?? fn.returnType, returned, name);
    if (!nativeExportName(name) || !value || fn.dependency) {
      module.fail(fn.name ?? { offset: 0 }, `Export '${name}' requires a C identifier and a supported scalar, nullable scalar return, or fixed aggregate of ABI scalars`);
    }
    if (!catchExportErrors && fn.throws !== undefined) {
      module.fail(fn.name, `Export '${name}' requires catchExportErrors for escaping typed throws`);
    }
    const abi = catchExportErrors ? nativeExportStatus(name, value, init, fn.throws !== undefined) : value;
    const release = catchExportErrors ? nativeRelease(`jayess_free_status_${name}`, abi)
      : (isNativeExportAggregate(fn.returnType) || isNativeExportUnion(fn.returnType)) &&
        nativeRelease(`jayess_free_return_${name}`, value);
    if (release) resultReleases.push(release);
    declare(abi);
    signatures.push({ name, parameters: parameters.map(({ abiType }) => abiType), result: abi.abiType });
    const unsafeABI = parameters.some(({ declarations = [] }) =>
      declarations.some(({ fields }) => fields.some(([, type]) => type.startsWith("*const "))));
    wrappers.push(`#[export_name = "${name}"]\npub ${unsafeABI ? "unsafe " : ""}extern "C" fn jayess_export_${wrappers.length}(${parameters.map(({ parameter }) => parameter).join(", ")})${abi.suffix} {
${catchExportErrors ? "" : init}    ${abi.result}
}`);
  }
  const buffers = nativeBufferSupport(declarations);
  const sequences = nativeSequenceSupport(declarations);
  const releases = [...buffers.signatures, ...sequences.signatures, ...resultReleases.map(({ signature }) => signature)];
  for (const { name } of releases) {
    if (module.nativeExports.has(name)) {
      module.fail({ offset: 0 }, `Export '${name}' is reserved when returning native buffers or sequences`);
    }
  }
  const layouts = [...declarations.values()];
  const callableNames = new Set([...signatures, ...releases].map(({ name }) => name));
  for (const { tags = [] } of layouts) {
    for (const { name } of tags) {
      if (callableNames.has(name)) module.fail({ offset: 0 }, `Export '${name}' is reserved for a native union tag`);
    }
  }
  const structs = layouts.map(({ name, fields }) => {
    const members = fields.map(([field, type]) => `pub ${field}: ${type}`).join(", ");
    return `#[repr(C)]\n#[derive(Default)]\npub struct ${name} { ${members} }`;
  });
  return {
    rust: [...structs, ...buffers.rust, ...sequences.rust, ...resultReleases.map(({ rust }) => rust), ...wrappers].join("\n\n") + "\n",
    header: emitNativeHeader(layouts, [...signatures, ...releases]),
  };
}
