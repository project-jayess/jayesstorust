const streamState = "(Vec<u8>, Option<Result<(), String>>)";
export const subprocessBufferType = `std::sync::Arc<(std::sync::Mutex<${streamState}>, std::sync::Condvar)>`;
export const subprocessCursorType = `std::sync::Arc<std::sync::Mutex<(${subprocessBufferType}, usize)>>`;
export const subprocessControlType = "std::sync::mpsc::SyncSender<()>";
export const subprocessStreamType = `std::rc::Rc<(${subprocessCursorType}, std::sync::Weak<${subprocessControlType}>)>`;
