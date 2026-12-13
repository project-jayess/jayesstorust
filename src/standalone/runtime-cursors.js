export function runtime_cursors() {
  return `
use std::cell::Cell;

struct GeneratorExchange {
    yielded: Option<V>,
    input: V,
}

impl Default for GeneratorExchange {
    fn default() -> Self { Self { yielded: None, input: V::Null } }
}

pub struct GeneratorPort(Rc<RefCell<GeneratorExchange>>);

struct Producer {
    body: TaskFuture,
    waiting_input: bool,
}

enum CursorPhase {
    Suspended(Producer),
    Running,
    Done(V),
}

struct CursorState {
    asynchronous: bool,
    pulling: Cell<bool>,
    phase: RefCell<CursorPhase>,
    exchange: Rc<RefCell<GeneratorExchange>>,
    owners: RefCell<BTreeMap<usize, Owner>>,
}

#[derive(Clone)]
pub struct Cursor(Rc<CursorState>);

impl CursorState {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        match &*self.phase.borrow() {
            CursorPhase::Done(value) => pending.extend(value.owner()),
            _ => pending.extend(self.owners.borrow().values().cloned()),
        }
    }
}

pub fn generator<F: std::future::Future<Output = V> + 'static>(
    captures: Vec<Capture>, asynchronous: bool, body: impl FnOnce(GeneratorPort) -> F,
) -> V {
    let exchange = Rc::new(RefCell::new(GeneratorExchange::default()));
    let producer = Producer { body: Box::pin(body(GeneratorPort(exchange.clone()))), waiting_input: false };
    let owners = captures.iter().filter_map(Capture::owner).map(|owner| (owner.id(), owner)).collect();
    V::Cursor(Cursor(Rc::new(CursorState {
        asynchronous,
        pulling: Cell::new(false),
        phase: RefCell::new(CursorPhase::Suspended(producer)),
        exchange,
        owners: RefCell::new(owners),
    }))).observed()
}

pub async fn yield_item(port: &GeneratorPort, item: V, receive: bool) -> V {
    let mut item = Some(item);
    let input = std::future::poll_fn(|_| {
        let mut exchange = port.0.borrow_mut();
        if let Some(item) = item.take() {
            exchange.yielded = Some(item);
            Poll::Pending
        } else {
            Poll::Ready(std::mem::replace(&mut exchange.input, V::Null))
        }
    }).await;
    if receive { input.observed() } else { V::Null }
}

impl Cursor {
    fn equal(&self, other: &Self) -> bool { Rc::ptr_eq(&self.0, &other.0) }

    fn completion(&self) -> Option<V> {
        let phase = self.0.phase.borrow();
        match &*phase {
            CursorPhase::Done(value) => Some(value.clone()),
            _ => None,
        }
    }

    fn finish(&self, value: V) {
        self.0.phase.replace(CursorPhase::Done(value));
        self.0.owners.borrow_mut().clear();
    }

    fn advance(&self, context: &mut Context<'_>, input: V) -> Poll<Option<V>> {
        // Release the cursor-state borrow before user code or a nested pull can run.
        let phase = self.0.phase.replace(CursorPhase::Running);
        let mut producer = match phase {
            CursorPhase::Suspended(producer) => producer,
            CursorPhase::Done(value) => {
                self.0.phase.replace(CursorPhase::Done(value));
                return Poll::Ready(None);
            }
            CursorPhase::Running => fault("Iterator already has an active pull"),
        };
        if producer.waiting_input { self.0.exchange.borrow_mut().input = input; }
        let result = {
            let _scope = CursorScope::enter(self);
            std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                let result = producer.body.as_mut().poll(context);
                if let Poll::Ready(value) = &result {
                    check_owner(Rc::as_ptr(&self.0) as usize, value.owner(), "Cyclic generator completion");
                }
                result
            }))
        };
        match result {
            Ok(Poll::Ready(value)) => {
                self.finish(value);
                Poll::Ready(None)
            }
            Ok(Poll::Pending) => {
                let yielded = self.0.exchange.borrow_mut().yielded.take();
                producer.waiting_input = yielded.is_some();
                self.0.phase.replace(CursorPhase::Suspended(producer));
                self.0.owners.borrow_mut().retain(|_, owner| owner.alive());
                yielded.map_or(Poll::Pending, |value| {
                    observe_value(&value);
                    Poll::Ready(Some(value))
                })
            }
            Err(error) => {
                self.0.exchange.replace(GeneratorExchange::default());
                self.finish(V::Null);
                std::panic::resume_unwind(error)
            }
        }
    }
}
`;
}
