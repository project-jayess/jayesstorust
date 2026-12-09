import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { scalarString } from "./emit-scalar-string.js";
import { emitNumeric } from "./emit-numeric.js";
import { emitArrayIntrinsic } from "./emit-array-intrinsic.js";
import { emitObjectIntrinsic } from "./emit-object-intrinsic.js";
import { emitThread } from "./emit-thread.js";
import { emitChannel } from "./emit-channel.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitFilesystemJson } from "./emit-filesystem-json.js";
import { emitBytes } from "./emit-bytes.js";
import { emitBuffer } from "./emit-buffer.js";
import { emitMime } from "./emit-mime.js";
import { emitLayout } from "./emit-layout.js";
import { emitColor } from "./emit-color.js";
import { emitUrl } from "./emit-url.js";
import { emitJson } from "./emit-json.js";
import { emitJsonValidation } from "./emit-json-validation.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitBackgroundTask } from "./emit-background-task.js";
import { emitLog } from "./emit-log.js";
import { emitHtml } from "./emit-html.js";
import { emitRegex, emitRegexReplacement } from "./emit-regex.js";
import { emitUuid } from "./emit-uuid.js";
import { emitCli } from "./emit-cli.js";
import { emitDate } from "./emit-date.js";
import { emitWatch } from "./emit-watch.js";
import { emitEvents } from "./emit-events.js";
import { rustType } from "./value-types.js";
import { emitKv } from "./emit-kv.js";
import { emitArchive } from "./emit-archive.js";
import { emitSet } from "./emit-set.js";
import { emitMap } from "./emit-map.js";
import { emitJoinAll } from "./emit-workqueue.js";
import { emitClipboard } from "./emit-clipboard.js";
import { emitDialog } from "./emit-dialog.js";
import { emitWebpAnimation } from "./emit-webp-animation.js";
import { emitCookie } from "./emit-cookie.js";
import { emitNet } from "./emit-net.js";
import { emitHttp } from "./emit-http.js";
import { emitAssert } from "./emit-assert.js";
import { emitPath } from "./emit-path.js";
import { emitProcess } from "./emit-process.js";
import { emitSystemExitCode } from "./emit-exit-status.js";
import { emitTerminal } from "./emit-terminal.js";
import { emitEncoding } from "./emit-encoding.js";
import { emitTest } from "./emit-test.js";
import { emitCsv } from "./emit-csv.js";
import { emitIni } from "./emit-ini.js";
import { emitDotenv } from "./emit-dotenv.js";
import { emitGlob } from "./emit-glob.js";
import { emitToml } from "./emit-toml.js";
import { emitConfig } from "./emit-config.js";
import { emitValidate } from "./emit-validate.js";
import { emitMarkdown } from "./emit-markdown.js";
import { emitYaml } from "./emit-yaml.js";
import { emitXml } from "./emit-xml.js";
import { emitCompress } from "./emit-compress.js";
import { emitDigest } from "./emit-digests.js";
import { emitCrypto } from "./emit-crypto.js";
import { emitIter } from "./emit-iter.js";
import { emitOs } from "./emit-os.js";
import { emitString } from "./emit-string.js";
import { emitQuerystring } from "./emit-querystring.js";
import { emitSubprocess } from "./emit-subprocess.js";
import { subprocessCommandOperations } from "../stdlib/subprocess-command-operations.js";
import { subprocessPipelineOperations } from "../stdlib/subprocess-pipeline.js";
import { emitSubprocessPipeline } from "./emit-subprocess-pipeline.js";
import { emitSubprocessResult } from "./emit-subprocess-result.js";
import { emitSubprocessHandle } from "./emit-subprocess-handle.js";
import { emitCancellation } from "./emit-cancellation.js";
import { emitStream } from "./emit-stream.js";
import { emitTypePredicate } from "./emit-type-predicate.js";
import { typePredicate } from "../semantic/type-predicate.js";
import { iteratorIntrinsics, emitIteratorIntrinsic } from "./emit-iterator-next.js";
import { emitAsyncWait, emitDeferredTask } from "./emit-async-task.js";
import { emitAsyncComposition } from "./emit-async-composition.js";
import { emitAsyncBatch } from "./emit-async-batch.js";
import { concurrentBatchOperation, emitConcurrentBatch } from "./emit-concurrent-batch.js";
import { emitAsyncSelection } from "./emit-async-selection.js";
import { asyncTaskControls } from "../stdlib/async-task-control.js";
import { emitAsyncTaskControl } from "./emit-async-task-control.js";
import { emitTime } from "./emit-time.js";
import { emitTimerTask, timerTaskOperations } from "./emit-timer-task.js";
import { cancellationTaskOperations, emitCancellationTask } from "./emit-cancellation-task.js";
import { emitTimerCallback } from "./emit-timer-callback.js";

const subprocessHandleOperations = new Set(["join", "kill", "stdout", "stderr"].map((name) => `subprocess.${name}`));

export function emitIntrinsic(operation, args, types, result) {
  const predicate = typePredicate(operation, types);
  if (predicate) {
    if (args.length === 1) return emitTypePredicate(args[0], types[0], predicate, operation);
    const test = emitTypePredicate("subject", types[0], predicate, operation);
    return `{ let subject = ${args[0]}; ${args.slice(1).map((arg) => `let _ = ${arg};`).join(" ")} ${test} }`;
  }
  if (iteratorIntrinsics.has(operation)) return emitIteratorIntrinsic(operation, args, types, result);
  if (operation === "async.waitSync") return emitAsyncWait(args[0]);
  if (timerTaskOperations.has(operation)) return emitTimerTask(operation, args);
  if (cancellationTaskOperations.has(operation)) return emitCancellationTask(operation, args);
  if (operation === "async.all" || operation === "async.allSettled") {
    return emitAsyncBatch(operation, args[0], types[0], result.result);
  }
  if (operation === concurrentBatchOperation) return emitConcurrentBatch(args[0], types[0], result.result);
  if (operation === "async.race" || operation === "async.any") return emitAsyncSelection(operation, args[0], types[0], result);
  if (asyncTaskControls.has(operation)) return emitAsyncTaskControl(operation, args);
  if (operation.startsWith("async.")) return emitAsyncComposition(operation, args, types, result);
  if (operation.startsWith("timers.")) return emitTimerCallback(operation, args, types, result);
  if (operation.startsWith("time.")) return emitTime(operation, args);
  if (/^(?:(?:deferred|background)\.)?fs\.(?:read|write)JsonSync$/u.test(operation)) {
    return emitFilesystemJson(operation, args, types);
  }
  if (operation.startsWith("deferred.fs.")) {
    const sync = operation.slice("deferred.".length);
    return emitDeferredTask(args, (values) => emitFilesystem(sync, values, sync.slice(0, -4)));
  }
  if (operation.startsWith("background.fs.")) {
    const sync = operation.slice("background.".length);
    return emitBackgroundTask(args, types, result.result,
      (values) => emitFilesystem(sync, values, sync.slice(0, -4)));
  }
  if (operation.startsWith("deferred.stream.")) {
    const sync = operation.slice("deferred.".length);
    return emitDeferredTask(args, (values) => emitStream(sync, values, types[0]));
  }
  if (operation.startsWith("cancellation.")) return emitCancellation(operation, args);
  const subprocessCommand = subprocessCommandOperations.get(operation);
  if (subprocessCommand) return emitSubprocess(operation, args, types, subprocessCommand);
  if (subprocessPipelineOperations.has(operation)) return emitSubprocessPipeline(operation, args, types);
  if (subprocessHandleOperations.has(operation)) return emitSubprocessHandle(operation, args[0]);
  if (operation.startsWith("stream.")) return emitStream(operation, args, types[0]);
  if (operation.startsWith("subprocess.")) return emitSubprocessResult(operation, args[0], types[0]);
  if (operation.startsWith("process.")) return emitProcess(operation, args);
  if (operation === "system.exitCode") return emitSystemExitCode(args[0]);
  if (operation.startsWith("terminal.")) return emitTerminal(operation, args);
  if (operation.startsWith("encoding.")) return emitEncoding(operation, args[0]);
  if (operation.startsWith("test.")) return emitTest(operation, args, types, result);
  if (operation.startsWith("csv.")) return emitCsv(operation, args[0], types[0]);
  if (operation.startsWith("ini.")) return emitIni(operation, args, types[0], result);
  if (operation.startsWith("dotenv.")) return emitDotenv(operation, args[0], types[0]);
  if (operation.startsWith("glob.")) return emitGlob(operation, args);
  if (operation.startsWith("toml.")) return emitToml(operation, args, types);
  if (operation.startsWith("config.")) return emitConfig(operation, args, types);
  if (operation.startsWith("validate.")) return emitValidate(operation, args, types);
  if (operation.startsWith("markdown.")) return emitMarkdown(operation, args);
  if (operation.startsWith("yaml.")) return emitYaml(operation, args, types);
  if (operation.startsWith("xml.")) return emitXml(operation, args, types);
  if (operation.startsWith("compress.")) return emitCompress(operation, args);
  if (operation.startsWith("crypto.")) return emitCrypto(operation, args, types);
  if (operation.startsWith("hash.") || operation.startsWith("deferred.hash.")) return emitDigest(operation, args, types);
  if (operation.startsWith("deferred.config.")) {
    return emitDeferredTask(args, (values) => emitConfig(operation.slice("deferred.".length), values, types));
  }
  if (operation.startsWith("iter.")) return emitIter(operation, args, types, result);
  if (operation.startsWith("os.")) return emitOs(operation);
  if (operation.startsWith("string.regex.")) return emitRegexReplacement(operation, args, true);
  if (operation.startsWith("string.")) return emitString(operation, args);
  if (operation.startsWith("querystring.")) return emitQuerystring(operation, args, types, result);
  if (operation.startsWith("path.")) return emitPath(operation, args);
  if (operation.startsWith("assert.")) return emitAssert(operation, args, types);
  if (operation.startsWith("bytes.")) return emitBytes(operation, args, types);
  if (operation.startsWith("buffer.")) return emitBuffer(operation, args, types);
  if (operation.startsWith("mime.")) return emitMime(operation, args[0]);
  if (operation.startsWith("layout.")) return emitLayout(operation, args);
  if (operation.startsWith("color.")) return emitColor(operation, args);
  if (operation.startsWith("url.")) return emitUrl(operation, args, types[0]);
  if (operation === "json.stringify") return emitJson(args[0], types[0]);
  if (operation === "json.stringifyPretty") return emitJson(args[0], types[0], { indent: args[1] ?? "2.0_f64" });
  if (operation === "json.validate" || operation === "json.isJsonText") return emitJsonValidation(operation, args[0]);
  if (operation.startsWith("json.")) return emitJsonAccess(operation, args);
  if (operation.startsWith("log.")) return emitLog(operation, args, types);
  if (operation.startsWith("html.")) return emitHtml(operation, args, types);
  if (operation.startsWith("regex.")) return emitRegex(operation, args);
  if (operation.startsWith("uuid.")) return emitUuid(operation, args);
  if (operation.startsWith("cli.")) return emitCli(operation, args, types);
  if (operation.startsWith("date.")) return emitDate(operation, args);
  if (operation.startsWith("watch.")) return emitWatch(operation, args);
  if (operation.startsWith("events.")) return emitEvents(operation, args, operation === "events.create" ? rustType(result) : undefined);
  if (operation.startsWith("kv.") || operation.startsWith("deferred.kv.")) return emitKv(operation, args, types);
  if (operation.startsWith("archive.") || operation.startsWith("deferred.archive.")) return emitArchive(operation, args, types);
  if (operation.startsWith("set.")) return emitSet(operation, args, types);
  if (operation.startsWith("map.")) return emitMap(operation, args, types);
  if (operation === "workqueue.joinAll") return emitJoinAll(args[0], types[0], result);
  if (operation.startsWith("clipboard.")) return emitClipboard(operation, args);
  if (operation.startsWith("dialog.")) return emitDialog(operation, args, types, result);
  if (operation.startsWith("image.animation.")) return emitWebpAnimation(operation, args, types);
  if (operation.startsWith("cookie.")) return emitCookie(operation, args, types);
  if (operation.startsWith("net.") || operation.startsWith("deferred.net.")) return emitNet(operation, args, types);
  if (operation.startsWith("http.")) return emitHttp(operation, args, types);
  if (operation.startsWith("fs.")) return emitFilesystem(operation, args);
  if (operation.startsWith("thread.")) return emitThread(operation, args, types);
  if (operation.startsWith("channel.")) return emitChannel(operation, args, types, result);
  if (operation.startsWith("array.")) return emitArrayIntrinsic(operation, args, types, result);
  if (operation.startsWith("object.")) return emitObjectIntrinsic(operation, args, types, result);
  if (operation.startsWith("math.") || operation.startsWith("number.")) return emitNumeric(operation, args);
  const value = args[0];
  const printable = printableValue(value, types[0]);
  switch (operation) {
    case "console.stdoutLine":
      return `println!("{}", ${printable})`;
    case "console.stderrLine":
      return `eprintln!("{}", ${printable})`;
    case "console.stdout":
      return `{ ${writeOutput(value)} }`;
    case "console.readLine":
      return `{ ${readLine} }`;
    case "console.prompt":
      return `{ ${writeOutput(value)} ${readLine} }`;
    case "console.readStdin":
      return '{ let mut text = String::new(); std::io::Read::read_to_string(&mut std::io::stdin().lock(), &mut text).expect("Could not read stdin as UTF-8"); std::rc::Rc::<str>::from(text) }';
    default:
      throw new TypeError(`Unsupported Rust intrinsic: ${operation}`);
  }
}

function printableValue(value, type) {
  if (type === "null") return `{ let _ = ${value}; "null" }`;
  if (isNullableType(type) || isUnionType(type)) return scalarString(value, type);
  return value;
}

function writeOutput(value) {
  return `print!("{}", ${value}); std::io::Write::flush(&mut std::io::stdout()).expect("Could not flush stdout");`;
}

const readLine = `let mut text = String::new();
    if std::io::stdin().read_line(&mut text).expect("Could not read stdin as UTF-8") == 0 {
        None
    } else {
        if text.ends_with('\\n') {
            text.pop();
            if text.ends_with('\\r') { text.pop(); }
        }
        Some(std::rc::Rc::<str>::from(text))
    }`;

