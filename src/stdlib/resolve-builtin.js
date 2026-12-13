import { consoleBuiltins } from "./console.js";
import { imageBuiltins } from "./skia.js";
import { canvasBuiltins } from "./canvas.js";
import { gpuBuiltins } from "./gpu.js";
import { windowBuiltins } from "./window.js";
import { webviewBuiltins } from "./webview.js";
import { mediaBuiltins } from "./media.js";
import { sokolBuiltins } from "./sokol.js";
import { rawSokolBuiltins } from "./sokol-raw.js";
import { sceneBuiltins } from "./skia-scene.js";
import { fontBuiltins } from "./font.js";
import { mathBuiltins, numberBuiltins } from "./numeric.js";
import { arrayBuiltins } from "./array.js";
import { objectBuiltins } from "./object.js";
import { threadBuiltins } from "./thread.js";
import { channelBuiltins } from "./channel.js";
import { backgroundFilesystemBuiltins, filesystemBuiltins } from "./filesystem.js";
import { bytesBuiltins } from "./bytes.js";
import { bufferBuiltins } from "./buffer.js";
import { mimeBuiltins } from "./mime.js";
import { layoutBuiltins } from "./layout.js";
import { colorBuiltins } from "./color.js";
import { urlBuiltins } from "./url.js";
import { jsonBuiltins } from "./json.js";
import { logBuiltins } from "./log.js";
import { htmlBuiltins } from "./html.js";
import { regexBuiltins } from "./regex.js";
import { uuidBuiltins } from "./uuid.js";
import { cliBuiltins } from "./cli.js";
import { dateBuiltins } from "./date.js";
import { watchBuiltins } from "./watch.js";
import { eventsBuiltins } from "./events.js";
import { kvBuiltins } from "./kv.js";
import { archiveBuiltins } from "./archive.js";
import { setBuiltins } from "./set.js";
import { mapBuiltins } from "./map.js";
import { workqueueBuiltins } from "./workqueue.js";
import { clipboardBuiltins } from "./clipboard.js";
import { dialogBuiltins } from "./dialog.js";
import { cookieBuiltins } from "./cookie.js";
import { netBuiltins } from "./net.js";
import { httpBuiltins } from "./http.js";
import { assertBuiltins } from "./assert.js";
import { pathBuiltins } from "./path.js";
import { processBuiltins } from "./process.js";
import { systemBuiltins } from "./system.js";
import { terminalBuiltins } from "./terminal.js";
import { encodingBuiltins } from "./encoding.js";
import { testBuiltins } from "./test.js";
import { csvBuiltins } from "./csv.js";
import { iniBuiltins } from "./ini.js";
import { dotenvBuiltins } from "./dotenv.js";
import { globBuiltins } from "./glob.js";
import { tomlBuiltins } from "./toml.js";
import { configBuiltins } from "./config.js";
import { validateBuiltins } from "./validate.js";
import { markdownBuiltins } from "./markdown.js";
import { yamlBuiltins } from "./yaml.js";
import { xmlBuiltins } from "./xml.js";
import { compressBuiltins } from "./compress.js";
import { hashBuiltins } from "./digests.js";
import { cryptoBuiltins } from "./crypto.js";
import { formBuiltins } from "./form.js";
import { iterBuiltins } from "./iter.js";
import { subprocessBuiltins } from "./subprocess.js";
import { cancellationBuiltins } from "./cancellation.js";
import { asyncTaskBuiltins } from "./async-task.js";
import { streamBuiltins } from "./stream.js";
import { iteratorBuiltins } from "./iterator.js";
import { timeBuiltins, timerBuiltins } from "./time.js";
import { osBuiltins } from "./os.js";
import { stringBuiltins } from "./string.js";
import { querystringBuiltins } from "./querystring.js";

const modules = new Map([
  ["jayess:thread", { exportsByName: threadBuiltins }],
  ["jayess:channel", { exportsByName: channelBuiltins }],
  ["jayess:array", { exportsByName: arrayBuiltins }],
  ["jayess:object", { exportsByName: objectBuiltins }],
  ["jayess:console", { exportsByName: consoleBuiltins }],
  ["jayess:fs", { exportsByName: filesystemBuiltins }],
  ["jayess:fs/background", { exportsByName: backgroundFilesystemBuiltins }],
  ["jayess:bytes", { exportsByName: bytesBuiltins }],
  ["jayess:buffer", { exportsByName: bufferBuiltins }],
  ["jayess:mime", { exportsByName: mimeBuiltins }],
  ["jayess:layout", { exportsByName: layoutBuiltins }],
  ["jayess:color", { exportsByName: colorBuiltins }],
  ["jayess:url", { exportsByName: urlBuiltins }],
  ["jayess:json", { exportsByName: jsonBuiltins }],
  ["jayess:log", { exportsByName: logBuiltins }],
  ["jayess:html", { exportsByName: htmlBuiltins }],
  ["jayess:regex", { exportsByName: regexBuiltins }],
  ["jayess:uuid", { exportsByName: uuidBuiltins }],
  ["jayess:cli", { exportsByName: cliBuiltins }],
  ["jayess:date", { exportsByName: dateBuiltins }],
  ["jayess:watch", { exportsByName: watchBuiltins }],
  ["jayess:events", { exportsByName: eventsBuiltins }],
  ["jayess:kv", { exportsByName: kvBuiltins }],
  ["jayess:archive", { exportsByName: archiveBuiltins }],
  ["jayess:collections/set", { exportsByName: setBuiltins }],
  ["jayess:collections/map", { exportsByName: mapBuiltins }],
  ["jayess:workqueue", { exportsByName: workqueueBuiltins }],
  ["jayess:clipboard", { exportsByName: clipboardBuiltins }],
  ["jayess:dialog", { exportsByName: dialogBuiltins }],
  ["jayess:cookie", { exportsByName: cookieBuiltins }],
  ["jayess:net", { exportsByName: netBuiltins }],
  ["jayess:http", { exportsByName: httpBuiltins }],
  ["jayess:assert", { exportsByName: assertBuiltins }],
  ["jayess:path", { exportsByName: pathBuiltins }],
  ["jayess:process", { exportsByName: processBuiltins }],
  ["jayess:system", { exportsByName: systemBuiltins }],
  ["jayess:terminal", { exportsByName: terminalBuiltins }],
  ["jayess:encoding", { exportsByName: encodingBuiltins }],
  ["jayess:test", { exportsByName: testBuiltins }],
  ["jayess:csv", { exportsByName: csvBuiltins }],
  ["jayess:ini", { exportsByName: iniBuiltins }],
  ["jayess:dotenv", { exportsByName: dotenvBuiltins }],
  ["jayess:glob", { exportsByName: globBuiltins }],
  ["jayess:toml", { exportsByName: tomlBuiltins }],
  ["jayess:config", { exportsByName: configBuiltins }],
  ["jayess:validate", { exportsByName: validateBuiltins }],
  ["jayess:markdown", { exportsByName: markdownBuiltins }],
  ["jayess:yaml", { exportsByName: yamlBuiltins }],
  ["jayess:xml", { exportsByName: xmlBuiltins }],
  ["jayess:compress", { exportsByName: compressBuiltins }],
  ["jayess:crypto", { exportsByName: cryptoBuiltins }],
  ["jayess:hash", { exportsByName: hashBuiltins }],
  ["jayess:form", { exportsByName: formBuiltins }],
  ["jayess:font", { exportsByName: fontBuiltins, fileOnly: true }],
  ["jayess:iter", { exportsByName: iterBuiltins }],
  ["jayess:os", { exportsByName: osBuiltins }],
  ["jayess:string", { exportsByName: stringBuiltins }],
  ["jayess:querystring", { exportsByName: querystringBuiltins }],
  ["jayess:subprocess", { exportsByName: subprocessBuiltins }],
  ["jayess:async", { exportsByName: new Map([...cancellationBuiltins, ...asyncTaskBuiltins]) }],
  ["jayess:stream", { exportsByName: streamBuiltins }],
  ["jayess:iterator", { exportsByName: iteratorBuiltins }],
  ["jayess:time", { exportsByName: timeBuiltins }],
  ["jayess:timers", { exportsByName: timerBuiltins }],
  ["jayess:math", { exportsByName: mathBuiltins }],
  ["jayess:number", { exportsByName: numberBuiltins }],
  ["jayess:image", { exportsByName: imageBuiltins, fileOnly: true }],
  ["jayess:canvas", { exportsByName: new Map([...canvasBuiltins, ...sceneBuiltins]), fileOnly: true }],
  ["jayess:gpu", { exportsByName: gpuBuiltins, fileOnly: true }],
  ["jayess:window", { exportsByName: windowBuiltins, fileOnly: true }],
  ["jayess:webview", { exportsByName: webviewBuiltins, fileOnly: true }],
  ["jayess:media", { exportsByName: mediaBuiltins, fileOnly: true }],
  ["jayess:sokol", { exportsByName: sokolBuiltins, fileOnly: true }],
  ["jayess:sokol/raw", { exportsByName: rawSokolBuiltins, fileOnly: true }],
]);

export function resolveBuiltin(edge, fail) {
  if (!edge.specifier?.startsWith("jayess:")) return false;
  const target = modules.get(edge.specifier);
  if (!target) fail(edge, `Unknown Jayess standard module '${edge.specifier}'`);
  edge.target = target;
  return true;
}
