import { subprocessBufferType } from "./subprocess-stream-types.js";

export const captureSubprocessStream = `
fn capture<R: std::io::Read + Send + 'static>(mut pipe: R, output: ${subprocessBufferType})
    -> std::io::Result<std::thread::JoinHandle<std::io::Result<()>>> {
    std::thread::Builder::new().spawn(move || {
        let mut chunk = [0_u8; 8192];
        loop {
            let result = pipe.read(&mut chunk);
            let mut state = output.0.lock().unwrap();
            match result {
                Ok(0) => { state.1 = Some(Ok(())); }
                Ok(size) => state.0.extend_from_slice(&chunk[..size]),
                Err(ref error) if error.kind() == std::io::ErrorKind::Interrupted => continue,
                Err(ref error) => { state.1 = Some(Err(error.to_string())); }
            }
            output.1.notify_all();
            if state.1.is_some() { return result.map(|_| ()); }
        }
    })
}
`;
