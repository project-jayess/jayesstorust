import { fileURLToPath } from "node:url";

const answer = (name) => ({ name, status: 42, stdout: "42" });
const tlsArgs = ["server", "server-key", "ca"].map((file) =>
  fileURLToPath(new URL(`../https-client/fixtures/${file}.pem`, import.meta.url)));

export const hostProbes = [
  ...[
    "file-streams", "async-streams", "stream-text", "stream-read-text", "stream-chunks", "stream-collection",
    "stream-copy", "stream-pipe-batch", "stream-cancellation", "collections-file-streams", "collections-subprocess", "hash",
    "subprocess-run", "subprocess-task", "subprocess-input", "subprocess-stdout", "subprocess-streams", "subprocess-timeout",
    "subprocess-cancellation", "subprocess-handles", "subprocess-pipeline",
    "timer-callbacks", "timer-arguments", "timer-sleep-dispatch", "timer-local-wait", "timer-typed-failures",
    "async-timer-cooperation", "async-worker-timers",
    "tcp", "tcp-connect-control", "tcp-cancellation", "tcp-listener", "tcp-scheduled-listener",
    "http-client", "http-server", "http-scheduled-client", "http-dispatch-local", "http-dispatch-timers", "http-send", "http-routing",
    "http-static", "http-signed-cookies", "http-streaming", "http-async-producer", "http-subprocess-stream", "http-stream-backpressure",
    "http-cooperative-transport",
  ].map(answer),
  { ...answer("subprocess-pipeline"), entry: "controls.js", label: "subprocess-pipeline-controls" },
  { ...answer("https-server"), args: tlsArgs },
];
