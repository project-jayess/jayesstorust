import { get, length, mutable, pop, push, join } from "jayess:array";
import { executableAttributes } from "../rust/executable-attributes.js";
import { edgeError } from "./module-graph.js";
import { functionIndex, linkProject } from "./link.js";
import { emitFunction } from "./emit-function.js";
import { emitModuleState } from "./emit-module-state.js";
import { emitClass } from "./emit-class.js";
import { rustFunction, rustInitializer } from "./rust-text.js";
import { runtime_values } from "./runtime-values.js";
import { runtimeNativeValue } from "./runtime-native-value.js";
import { runtime_callables } from "./runtime-callables.js";
import { runtime_captures } from "./runtime-captures.js";
import { runtime_storage } from "./runtime-storage.js";
import { runtime_arrays } from "./runtime-arrays.js";
import { runtime_array_callbacks } from "./runtime-array-callbacks.js";
import { runtime_aggregates } from "./runtime-aggregates.js";
import { runtime_patterns } from "./runtime-patterns.js";
import { runtime_text } from "./runtime-text.js";
import { runtime_numeric } from "./runtime-numeric.js";
import { runtime_filesystem } from "./runtime-filesystem.js";
import { runtime_file_data } from "./runtime-file-data.js";
import { runtime_file_paths } from "./runtime-file-paths.js";
import { runtime_file_metadata } from "./runtime-file-metadata.js";
import { runtime_file_json } from "./runtime-file-json.js";
import { runtime_file_trees } from "./runtime-file-trees.js";
import { runtime_path } from "./runtime-path.js";
import { runtimeConsole } from "./runtime-console.js";
import { runtime_process_info } from "./runtime-process-info.js";
import { runtime_os } from "./runtime-os.js";
import { runtime_querystring } from "./runtime-querystring.js";
import { runtimeUrl } from "./runtime-url.js";
import { runtime_json } from "./runtime-json.js";
import { runtime_json_serialize } from "./runtime-json-serialize.js";
import { runtimeConfigText } from "./runtime-config-text.js";
import { runtimeConfig } from "./runtime-config.js";
import { optionalRuntime } from "./optional-runtime.js";
import { runtimeDataText } from "./runtime-data-text.js";
import { runtimeAssert } from "./runtime-assert.js";
import { runtimeTest } from "./runtime-test.js";
import { runtime_module_state } from "./runtime-module-state.js";
import { runtime_native_scalars } from "./runtime-native-scalars.js";
import { runtime_native_collections } from "./runtime-native-collections.js";
import { runtime_abi_aggregates } from "./runtime-abi-aggregates.js";
import { runtime_exceptions } from "./runtime-exceptions.js";
import { runtime_tasks } from "./runtime-tasks.js";
import { runtime_task_scheduler } from "./runtime-task-scheduler.js";
import { runtimeSchedulerSources } from "./runtime-scheduler-sources.js";
import { runtime_task_composition } from "./runtime-task-composition.js";
import { runtime_task_batch } from "./runtime-task-batch.js";
import { runtime_task_selection } from "./runtime-task-selection.js";
import { runtime_task_controls } from "./runtime-task-controls.js";
import { runtime_cancellation } from "./runtime-cancellation.js";
import { waitListenersRuntime } from "../rust/wait-listeners.js";
import { cancellationRuntime } from "../rust/cancellation-runtime.js";
import { taskControlOrder } from "../rust/task-control-order.js";
import { runtime_classes } from "./runtime-classes.js";
import { runtime_class_keys } from "./runtime-class-keys.js";
import { runtime_class_fields } from "./runtime-class-fields.js";
import { runtime_class_members } from "./runtime-class-members.js";
import { runtime_bytes } from "./runtime-bytes.js";
import { runtime_byte_ranges } from "./runtime-byte-ranges.js";
import { runtime_buffer } from "./runtime-buffer.js";
import { runtime_encoding } from "./runtime-encoding.js";
import { runtime_dictionaries } from "./runtime-dictionaries.js";
import { runtime_abi_matching } from "./runtime-abi-matching.js";
import { runtime_worker_transfer } from "./runtime-worker-transfer.js";
import { runtime_workers } from "./runtime-workers.js";
import { runtime_thread } from "./runtime-thread.js";
import { runtime_async_worker } from "./runtime-async-worker.js";
import { runtimeBackgroundResult } from "./runtime-background-result.js";
import { runtimeNetworkControl } from "./runtime-network-control.js";
import { runtimeHttpMessage } from "./runtime-http-message.js";
import { runtimeSceneMarkup } from "./runtime-scene-markup.js";
import { emitDesktopSources } from "./desktop-sources.js";
import { runtimeCookie } from "./runtime-cookie.js";
import { runtime_channels } from "./runtime-channels.js";
import { runtime_workqueues } from "./runtime-workqueues.js";
import { runtime_cursor_ownership } from "./runtime-cursor-ownership.js";
import { runtimeOwnerRoots } from "./runtime-owner-roots.js";
import { runtimeObservationScope } from "./runtime-observation-scope.js";
import { runtimeEvaluationOwnership } from "./runtime-evaluation-ownership.js";
import { runtime_cursors } from "./runtime-cursors.js";
import { runtime_iterator_pulls } from "./runtime-iterator-pulls.js";
import { runtime_value_shapes } from "./runtime-value-shapes.js";
import { runtime_iter } from "./runtime-iter.js";
import { runtime_iter_callbacks } from "./runtime-iter-callbacks.js";
import { runtime_records } from "./runtime-records.js";
import { runtime_native_iterator } from "./runtime-native-iterator.js";
import { validateWorkers } from "./worker-effects.js";
import { projectAnalysis } from "./project-analysis.js";
import { validateShapeAssignments } from "./shape-validation.js";
import { validateCallBodies } from "./validate-call-body.js";
import { emitShapeExamples } from "./shape-examples.js";
import { emitFieldKinds } from "./class-field-shapes.js";
import { localExceptionRuntime } from "../rust/local-exception-runtime.js";
import { catchFutureRuntime } from "../rust/catch-future-runtime.js";
import { jsonValidator, jsonReader } from "../rust/json-validation-runtime.js";
import { jsonValidationLexemes } from "../rust/json-validation-lexemes.js";
import { streamCopyRuntime } from "../rust/stream-copy-runtime.js";
import { emitLibrary } from "./emit-library.js";
import { emptyLibrary } from "./library-options.js";
import { runtimeUuidShape } from "./runtime-uuid.js";
import { emitRuntimeCrates } from "./runtime-crates.js";
import { hasCef, webguiExitLoop } from "./webgui-members.js";
import { cefMainWrapper } from "../rust/cef-entry.js";

function emitMain(target, initializers, native) {
  const cef = hasCef(native);
  const desktop = webguiExitLoop(native);
  const execute = desktop === "" ? join(["        ", target, "(vec![])\n"], "")
    : join(["        let result = ", target, "(vec![]);\n", desktop, "        result\n"], "");
  return join([
    cef ? join([cefMainWrapper, "\nfn jayess_cef_main() -> i32 {\n"], "") : "fn main() {\n",
    "    let result = std::panic::catch_unwind(|| {\n", initializers,
    execute, "    });\n",
    "    match result {\n",
    cef ? "        Ok(value) => runtime::finish_status(value).unwrap_or(0),\n" : "        Ok(value) => runtime::finish_process(value),\n",
    cef ? "        Err(error) => runtime::report_unhandled(error),\n" : "        Err(error) => runtime::unhandled(error),\n",
    "    }\n",
    "}\n",
  ], "");
}

export function emit(modules, native, library = emptyLibrary(), consoleEnabled = true) {
  const entry = get(modules, 0);
  if (entry === null) { throw "Missing entry module"; }
  const mainIndex = library.enabled ? -1 : functionIndex(entry, "main");
  const main = get(entry.functions, mainIndex);
  if (main === null && hasCef(native)) { throw "jayess:cef requires an executable entry point"; }
  if (main !== null && main.asynchronous) { edgeError(entry, main.offset, "main must be synchronous"); }
  if (main !== null && main.generating) { edgeError(entry, main.offset, "main cannot be a generator"); }
  if (main !== null && length(main.args) !== 0) {
    throw join([entry.filename, ": main must accept zero parameters"], "");
  }
  const runtime = mutable(["// Generated by the Jayess standalone compiler.\n",
    executableAttributes(main !== null, consoleEnabled),
    "#![allow(dead_code, non_snake_case, unused_variables, unused_mut, unused_labels, unreachable_code)]\n",
    "mod runtime {\n", runtime_values(), runtimeNativeValue(), localExceptionRuntime, runtime_exceptions(), runtime_callables(),
    runtime_captures(), runtime_storage(), runtime_tasks(), runtime_task_scheduler(), runtimeSchedulerSources(),
    runtimeOwnerRoots(), runtimeObservationScope(), runtimeEvaluationOwnership(), runtime_cursor_ownership(),
    runtime_cursors(), runtime_iterator_pulls(), runtime_value_shapes(),
    runtime_iter(), runtime_iter_callbacks(),
    runtime_task_composition(), runtime_task_batch(), catchFutureRuntime,
    runtime_task_selection(), runtime_task_controls(), runtime_cancellation(),
    runtime_worker_transfer(), runtime_workers(), runtime_thread(), runtimeBackgroundResult(), runtime_async_worker(),
    runtimeNetworkControl(), runtimeHttpMessage(), runtimeCookie(),
    runtime_channels(), runtime_workqueues(),
    waitListenersRuntime, cancellationRuntime, taskControlOrder,
    runtime_classes(), runtime_class_keys(), runtime_class_fields(), runtime_class_members(),
    runtime_bytes(), runtime_byte_ranges(), runtime_buffer(), runtime_encoding(), runtimeUuidShape(),
    runtime_records(), runtime_aggregates(), runtime_patterns(), runtime_arrays(), runtime_dictionaries(), runtimeSceneMarkup(),
    runtime_array_callbacks(), runtime_text(), runtime_numeric(),
    runtime_filesystem(), runtime_file_data(), runtime_file_paths(), runtime_file_metadata(), runtime_file_json(), runtime_file_trees(),
    streamCopyRuntime(), runtime_path(), runtimeConsole(), runtime_process_info(),
    runtime_os(), runtime_querystring(), runtimeUrl(),
    jsonValidator(), jsonValidationLexemes(), jsonReader(), runtime_json(), runtime_json_serialize(), runtime_module_state(),
    runtimeConfigText(), runtimeConfig(), runtimeDataText(),
    optionalRuntime(modules),
    runtimeAssert(), runtimeTest(),
    native.typed || library.enabled ? runtime_native_scalars() : "",
    native.typed ? runtime_native_collections() : "",
    native.typed ? runtime_native_iterator() : "",
    library.enabled ? runtime_abi_aggregates() : "", library.enabled ? runtime_abi_matching() : ""]);
  const parts = mutable(["}\nuse runtime::V;\n", join(native.wrappers, "")]);
  const initializers = mutable([""]);
  pop(initializers);
  const linkedModules = linkProject(modules, native);
  const analysis = projectAnalysis(native);
  var header = "";
  for (const linked of linkedModules) {
    const module = get(modules, linked.id);
    if (module === null) { throw "Missing source module"; }
    if (length(module.initializers) > 0) {
      push(parts, emitModuleState(module, linked.members, linked.id, analysis));
      push(initializers, join(["        ", rustInitializer(linked.id), "();\n"], ""));
    }
    for (const declaration of module.classes) { push(parts, emitClass(module, linked.members, declaration, analysis)); }
    var index = 0;
    for (const declaration of module.functions) {
      push(parts, emitFunction(module, linked.members, declaration, rustFunction(linked.id, index), analysis));
      index = index + 1;
    }
  }
  validateWorkers(analysis.workers);
  if (main === null && hasCef(native)) { throw "jayess:cef requires an executable entry point"; }
  push(parts, emitFieldKinds(analysis.shapes, analysis.layouts));
  validateShapeAssignments(analysis.shapes, analysis.layouts);
  validateCallBodies(analysis.shapes, analysis.layouts, mainIndex < 0 ? "" : rustFunction(0, mainIndex));
  push(parts, emitShapeExamples(analysis.shapes, analysis.layouts));
  if (library.enabled) {
    for (const linked of linkedModules) {
      if (linked.id === 0) {
        const emitted = emitLibrary(entry, linked.exports, library, initializers);
        push(parts, emitted.rust);
        header = emitted.header;
      }
    }
  }
  if (main !== null) { push(parts, emitMain(rustFunction(0, mainIndex), join(initializers, ""), native)); }
  return { rust: join([join(runtime, ""), emitRuntimeCrates(native, modules), join(parts, ""), emitDesktopSources(native)], ""),
    executable: main !== null, header };
}
