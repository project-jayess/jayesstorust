# Thread channels

`jayess:channel` provides a shared FIFO queue. Use `channel.create(example)` to infer its message type from a transferable example. The queue starts empty. Scalars, byte buffers, immutable sequences, and fixed-shape arrays and objects are copied on send.

```js
import * as channel from "jayess:channel";

const inbox = channel.create({ score: 0, label: "" });
channel.send(inbox, { score: 42, label: "ready" });
const item = channel.receive(inbox);
```

Pass the channel handle itself in a worker's argument list to share the queue across threads. You can also return a channel handle from a worker. Channel handles cannot be stored inside queued messages.

`receive` is nonblocking and returns `null` when the queue is empty. `close` prevents new sends and leaves queued messages available to receive. `isClosed` reports the shared close state. Sending to a closed channel produces a runtime error.

`receiveBlocking(channel)` waits when the queue is empty and open. Sending a message wakes a receiver, and closing the channel wakes all waiting receivers. Queued messages remain available in FIFO order. A closed, drained channel returns `null`. Use another thread to send or close when the calling thread waits on an empty queue.

`receiveWithin(channel, milliseconds)` waits up to a whole, nonnegative number of milliseconds. It returns a queued value as soon as one is available, or `null` if the wait expires or the channel closes empty. Zero checks the queue immediately. An invalid timeout throws a catchable string.

Run `node custom-test/thread-channel/run.js` to verify communication and message copying between native threads.

Run `node custom-test/channel-blocking/run.js` to verify waking on send and close, and draining after close.

Run `node custom-test/channel-timed/run.js` to verify timed waits, invalid durations, and zero-timeout reads.
