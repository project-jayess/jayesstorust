import { listenerCallbackType } from "./value-types.js";

export const netListenerScheduler = `
type JayessScheduledListener = std::rc::Rc<std::cell::RefCell<Option<(
    std::net::TcpListener, ${listenerCallbackType},
    Option<JayessTimerToken>,
)>>>;

fn jayess_listener_poll_error(error: std::io::Error) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", format!("net.listen: {}", error))));
}

fn jayess_listener_schedule(handle: &JayessScheduledListener) {
    let weak = std::rc::Rc::downgrade(handle);
    let token = jayess_timer_schedule_job(std::time::Duration::from_millis(5), true, move || {
        let Some(handle) = weak.upgrade() else { return false; };
        let (accepted, callback) = {
            let state = handle.borrow();
            let Some((listener, callback, _)) = state.as_ref() else { return false; };
            listener.set_nonblocking(true).unwrap_or_else(|error| jayess_listener_poll_error(error));
            let accepted = listener.accept();
            listener.set_nonblocking(false).unwrap_or_else(|error| jayess_listener_poll_error(error));
            (accepted, callback.clone())
        };
        match accepted {
            Ok((socket, _)) => {
                socket.set_nonblocking(false).unwrap_or_else(|error| jayess_listener_poll_error(error));
                callback(std::rc::Rc::new(std::cell::RefCell::new(Some(socket))));
            }
            Err(error) if error.kind() == std::io::ErrorKind::WouldBlock => (),
            Err(error) => jayess_listener_poll_error(error),
        }
        true
    });
    if let Some((_, _, scheduled)) = handle.borrow_mut().as_mut() {
        *scheduled = Some(token);
    }
}

fn jayess_listener_close(handle: JayessScheduledListener) {
    if let Some((_, _, Some(token))) = handle.borrow_mut().take() {
        jayess_timer_clear(&token);
    }
}
`;
