export const timerTokenRuntime = `
type JayessTimerToken = std::rc::Rc<JayessTimerState>;

struct JayessTimerState {
    id: u64,
    finished: std::cell::Cell<bool>,
    running: std::cell::Cell<bool>,
}
`;
