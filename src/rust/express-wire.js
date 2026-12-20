import { expressWireServer } from "./express-wire-server.js";
import { expressWireRequest } from "./express-wire-request.js";
import { expressWireReply } from "./express-wire-reply.js";
import { expressWireStream } from "./express-wire-stream.js";
import { expressWireTls } from "./express-wire-tls.js";
import { httpUploadCleanup } from "./http-upload-cleanup.js";

export const expressWire = `${expressWireServer}${expressWireRequest}${expressWireReply}${expressWireStream}${expressWireTls}${httpUploadCleanup}`;
