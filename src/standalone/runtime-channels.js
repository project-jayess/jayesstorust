export function runtime_channels() {
  return `
#[derive(Default)]
struct ChannelState {
    messages: std::collections::VecDeque<WorkerValue>,
    closed: bool,
}

impl ChannelState {
    fn waits(&mut self) -> bool { self.messages.is_empty() && !self.closed }
}

#[derive(Default)]
struct ChannelQueue {
    state: std::sync::Mutex<ChannelState>,
    ready: std::sync::Condvar,
}

#[derive(Clone)]
pub struct Channel(Arc<ChannelQueue>);

impl Channel {
    fn equal(&self, other: &Self) -> bool { Arc::ptr_eq(&self.0, &other.0) }

    fn read(&self, wait: ChannelWait) -> V {
        let state = self.0.state.lock().expect("channel state");
        let mut state = match wait {
            ChannelWait::Immediate => state,
            ChannelWait::Blocking => self.0.ready.wait_while(state, ChannelState::waits).expect("channel state"),
            ChannelWait::Timed(duration) => self.0.ready.wait_timeout_while(state, duration, ChannelState::waits)
                .expect("channel state").0,
        };
        let value = state.messages.pop_front();
        drop(state);
        value.map_or(V::Null, WorkerValue::restore)
    }
}

enum ChannelWait {
    Immediate,
    Blocking,
    Timed(std::time::Duration),
}

fn channel(value: &V) -> &Channel {
    let V::Channel(channel) = value else { fault("Expected a channel handle"); };
    channel
}

fn channel_message(value: &V) -> WorkerValue {
    WorkerValue::copy(value, false).unwrap_or_else(|_| fault("Channel messages require transferable data without handles"))
}

pub fn channel_create(args: Vec<V>) -> V {
    drop(channel_message(&args[0]));
    V::Channel(Channel(Arc::new(ChannelQueue::default())))
}

pub fn channel_send(args: Vec<V>) -> V {
    let queue = &channel(&args[0]).0;
    let message = channel_message(&args[1]);
    let mut state = queue.state.lock().expect("channel state");
    if state.closed {
        drop(state);
        fault("Cannot send to a closed channel");
    }
    state.messages.push_back(message);
    drop(state);
    queue.ready.notify_one();
    V::Null
}

pub fn channel_receive(args: Vec<V>) -> V { channel(&args[0]).read(ChannelWait::Immediate) }

pub fn channel_receiveBlocking(args: Vec<V>) -> V { channel(&args[0]).read(ChannelWait::Blocking) }

pub fn channel_receiveWithin(args: Vec<V>) -> V {
    let timeout = whole_duration(&args[1], "channel.receiveWithin");
    if Instant::now().checked_add(timeout).is_none() { fault("channel.receiveWithin duration is out of range"); }
    channel(&args[0]).read(ChannelWait::Timed(timeout))
}

pub fn channel_close(args: Vec<V>) -> V {
    let queue = &channel(&args[0]).0;
    queue.state.lock().expect("channel state").closed = true;
    queue.ready.notify_all();
    V::Null
}

pub fn channel_isClosed(args: Vec<V>) -> V {
    V::Bool(channel(&args[0]).0.state.lock().expect("channel state").closed)
}
`;
}
