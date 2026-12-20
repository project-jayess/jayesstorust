export const expressRoutingRuntime = `
#[derive(Clone)]
enum ExpressAction<H> {
    Callback(H),
    Parse(ExpressBodyParser),
    Middleware(ExpressMiddleware),
}

#[derive(Clone)]
enum ExpressLayer<H> {
    Route(String, ExpressPattern, Vec<ExpressAction<H>>),
    Middleware(String, ExpressAction<H>),
    Mount(String, std::rc::Rc<[ExpressLayer<H>]>),
    Error(String, ExpressAction<H>),
}

struct ExpressMatch<'a, H> {
    offset: usize,
    params: Vec<(&'a str, &'a str)>,
    actions: &'a [ExpressAction<H>],
    route: bool,
    error: bool,
}

struct ExpressMatches<'a, H> {
    frames: Vec<(usize, std::slice::Iter<'a, ExpressLayer<H>>)>,
    method: &'a str,
    path: &'a str,
}

impl<'a, H> ExpressMatches<'a, H> {
    fn new(layers: &'a [ExpressLayer<H>], method: &'a str, path: &'a str) -> Self {
        Self { frames: vec![(0, layers.iter())], method, path }
    }
}

impl<'a, H> Iterator for ExpressMatches<'a, H> {
    type Item = ExpressMatch<'a, H>;

    fn next(&mut self) -> Option<Self::Item> {
        while let Some((offset, frame)) = self.frames.last_mut() {
            let Some(layer) = frame.next() else { self.frames.pop(); continue; };
            let offset = *offset;
            let remaining = &self.path[offset..];
            match layer {
                ExpressLayer::Mount(prefix, nested) => {
                    if let Some(length) = express_prefix_len(remaining, prefix) {
                        self.frames.push((offset + length, nested.iter()));
                    }
                }
                ExpressLayer::Route(method, pattern, actions) => {
                    if method != self.method { continue; }
                    let path = if remaining.is_empty() { "/" } else { remaining };
                    if let Some(params) = pattern.capture(path) {
                        return Some(ExpressMatch { offset, params, actions, route: true, error: false });
                    }
                }
                ExpressLayer::Middleware(prefix, action) | ExpressLayer::Error(prefix, action) => {
                    let Some(length) = express_prefix_len(remaining, prefix) else { continue; };
                    return Some(ExpressMatch { offset: offset + length, params: Vec::new(),
                        actions: std::slice::from_ref(action), route: false, error: matches!(layer, ExpressLayer::Error(..)) });
                }
            }
        }
        None
    }
}
`;
