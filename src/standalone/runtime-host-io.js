import { join } from "jayess:array";
import { runtimeProcessCore } from "./runtime-process-core.js";
import { runtimeProcessOperations } from "./runtime-process-operations.js";
import { runtimeProcessPipeline } from "./runtime-process-pipeline.js";
import { runtimeStreamReader } from "./runtime-stream-reader.js";
import { runtimeFileStream } from "./runtime-file-stream.js";
import { runtimeStreamPipe } from "./runtime-stream-pipe.js";
import { runtimeStreamTasks } from "./runtime-stream-tasks.js";

export function runtimeHostIo() {
  return join([runtimeProcessCore(), runtimeProcessOperations, runtimeProcessPipeline(),
    runtimeStreamReader(), runtimeFileStream, runtimeStreamPipe(), runtimeStreamTasks], "");
}
