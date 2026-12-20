import { expressBodyRuntime } from "./express-body.js";
import { expressCore } from "./express-core.js";
import { expressPatternRuntime } from "./express-pattern.js";
import { expressRoutingRuntime } from "./express-routing.js";
import { expressPipelineRuntime } from "./express-pipeline.js";
import { expressListenerRuntime } from "./express-listener.js";
import { expressContextRuntime } from "./express-context.js";
import { expressDeadlines } from "./express-deadlines.js";
import { expressCorsRuntime } from "./express-cors.js";
import { expressRateLimitRuntime } from "./express-rate-limit.js";
import { expressSessionRuntime } from "./express-session.js";
import { expressMiddlewareRuntime } from "./express-middleware-runtime.js";

export const expressShared = `${expressBodyRuntime}${expressCore}${expressPatternRuntime}${expressRoutingRuntime}
${expressPipelineRuntime}${expressListenerRuntime}${expressContextRuntime}${expressDeadlines}
${expressCorsRuntime}${expressRateLimitRuntime}${expressSessionRuntime}${expressMiddlewareRuntime}`;
