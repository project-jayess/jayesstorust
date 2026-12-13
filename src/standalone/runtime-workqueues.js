export function runtime_workqueues() {
  return `
pub fn workqueue_run(args: Vec<V>) -> V { thread_spawn(args) }

pub fn workqueue_runAll(jobs: Vec<Vec<V>>) -> V {
    let jobs: Vec<_> = jobs.iter().map(|args| worker_inputs(args)).collect();
    V::array(jobs.into_iter().map(|(code, inputs)| spawn_thread(code, inputs)).collect())
}

pub fn workqueue_joinAll(args: Vec<V>) -> V {
    let handles = with_items(&args[0], <[V]>::to_vec);
    V::sequence(handles.iter().map(|handle| {
        worker_result(join_worker(handle)).unwrap_or_else(|reason| raise(reason))
    }).collect())
}
`;
}
