export function runtimeTest() {
  return `
pub fn test_test(args: Vec<V>) -> V {
    text(&args[0]);
    require_callback(&args[1], 0, "test.test");
    V::record(vec![("name", args[0].clone()), ("fn", args[1].clone())])
}

async fn run_test_case(case: V) -> (bool, V) {
    let (name, callback) = with_object_fields(&case, |fields| {
        let name = fields.get("name").unwrap_or_else(|| fault("test.run requires a test name"));
        text(name);
        let callback = fields.get("fn").unwrap_or_else(|| fault("test.run requires a test callback"));
        require_callback(callback, 0, "test.run");
        (name.clone(), callback.clone())
    });
    let (passed, error) = match jayess_catch_future(callback_result(callback, vec![], "test.run")).await {
        Ok(_) => (true, V::Null),
        Err(payload) => (false, string_exception(payload)),
    };
    (passed, V::record(vec![
        ("name", name), ("passed", V::Bool(passed)), ("failed", V::Bool(!passed)),
        ("error", error), ("durationMillis", V::Number(0.0)),
    ]))
}

pub fn test_run(args: Vec<V>) -> V {
    captured_task(args, |args| async move {
        let cases = with_items(&args[0], <[V]>::to_vec);
        let mut results = Vec::with_capacity(cases.len());
        let mut passed = 0;
        for case in cases {
            let (success, result) = run_test_case(case).await;
            if success { passed += 1; }
            results.push(result);
        }
        let total = results.len();
        V::record(vec![
            ("total", V::Number(total as f64)), ("passed", V::Number(passed as f64)),
            ("failed", V::Number((total - passed) as f64)), ("results", V::sequence(results)),
        ])
    })
}
`;
}
