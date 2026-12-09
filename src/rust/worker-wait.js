export const usesWorkerWait = (operation) => operation === "async.spawn" || operation === "http.dispatch" ||
  operation === "subprocess.spawnPipeline" ||
  operation?.startsWith("background.fs.") || operation?.startsWith("http.request") ||
  operation?.startsWith("deferred.net.connectWith");

export const workerWaitRuntime = `
struct JayessWorker<T> {
    handle: std::thread::JoinHandle<T>,
    readiness: std::sync::Arc<JayessWorkerReadiness>,
}

impl<T: Send + 'static> JayessWorker<T> {
    fn spawn(work: impl FnOnce() -> T + Send + 'static) -> std::io::Result<Self> {
        let readiness = std::sync::Arc::new(JayessWorkerReadiness::default());
        let completion = JayessWorkerCompletion(readiness.clone());
        let handle = std::thread::Builder::new().spawn(move || {
            let _completion_guard = completion;
            work()
        })?;
        Ok(Self { handle, readiness })
    }

    fn join(self) -> std::thread::Result<T> {
        jayess_wait_first(&[JayessTaskReadiness::Worker(self.readiness)]);
        self.handle.join()
    }
}
`;
