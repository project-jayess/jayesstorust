export function runtimeBackgroundResult() {
  return `
struct BackgroundState<T> {
    outcome: Option<(Instant, T)>,
    wake: Option<Waker>,
}

struct BackgroundResult<T>(Arc<std::sync::Mutex<BackgroundState<T>>>);

impl<T> Clone for BackgroundResult<T> {
    fn clone(&self) -> Self { Self(self.0.clone()) }
}

impl<T> Default for BackgroundResult<T> {
    fn default() -> Self {
        Self(Arc::new(std::sync::Mutex::new(BackgroundState { outcome: None, wake: None })))
    }
}

impl<T> BackgroundResult<T> {
    fn start(run: impl FnOnce() -> T + Send + 'static) -> io::Result<Self> where T: Send + 'static {
        let result = Self::default();
        let worker = result.clone();
        std::thread::Builder::new().spawn(move || worker.finish(run()))?;
        Ok(result)
    }

    fn finish(&self, result: T) {
        let wake = {
            let mut state = self.0.lock().expect("background result");
            state.outcome = Some((Instant::now(), result));
            state.wake.take()
        };
        if let Some(wake) = wake { wake.wake(); }
    }

    fn ready_at(&self, wake: &Waker) -> Option<Instant> {
        let mut state = self.0.lock().expect("background result");
        if let Some((when, _)) = &state.outcome { return Some(*when); }
        state.wake = Some(wake.clone());
        None
    }

    fn take(&self) -> T {
        self.0.lock().expect("background result").outcome.take().expect("background outcome").1
    }

    async fn wait(self, deadline: Option<Instant>, token: Option<&JayessControlToken>) -> T {
        self.wait_controlled(deadline, token, true).await.unwrap_or_else(|outcome| {
            check_cutoff(outcome);
            unreachable!("expected a background stop")
        })
    }

    async fn wait_controlled<'a>(
        self, deadline: Option<Instant>, token: Option<&'a JayessControlToken>, dispatch: bool,
    ) -> Result<T, JayessTaskOutcome<'a>> {
        std::future::poll_fn(|context| {
            let ready = self.ready_at(context.waker());
            let completed = match jayess_task_outcome(Instant::now(), ready, deadline, token) {
                Some(JayessTaskOutcome::Completed) => true,
                Some(stopped) => return Poll::Ready(Err(stopped)),
                None => false,
            };
            let limit = ready.into_iter().chain(deadline).min();
            if dispatch && dispatch_scheduler_source(context, limit, true) {
                context.waker().wake_by_ref();
                return Poll::Pending;
            }
            if completed { return Poll::Ready(Ok(self.take())); }
            suspend_task(deadline, token);
            Poll::Pending
        }).await
    }
}
`;
}
