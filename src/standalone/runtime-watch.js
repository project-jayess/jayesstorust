import { join } from "jayess:array";
import { watchRuntime } from "../rust/watch-snapshot.js";

export function runtimeWatch() {
  return join([watchRuntime, `
fn watcher(value: &V) -> Rc<RefCell<Option<WatchState>>> { native_payload(value, "watchHandle") }

pub fn watch_watch(args: Vec<V>) -> V {
    empty_options(args.get(1), "watch.watch");
    let state = io_result(watch_open(text(&args[0])), "watch.watch");
    V::native_value("watchHandle", RefCell::new(Some(state)))
}

pub fn watch_poll(args: Vec<V>) -> V {
    let changes = io_result(watch_changes(&mut watcher(&args[0]).borrow_mut()), "watch.poll");
    V::sequence(changes.into_iter().map(|(kind, path)|
        V::record(vec![("type", V::text(kind)), ("path", V::text(path))])).collect())
}

pub fn watch_close(args: Vec<V>) -> V {
    watcher(&args[0]).borrow_mut().take();
    V::Null
}

pub fn watch_isWatcher(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "watchHandle") }
`], "");
}
