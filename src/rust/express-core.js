export const expressCore = `
struct ExpressApplication<H, S> {
    layers: std::cell::RefCell<Vec<ExpressLayer<H>>>,
    server: std::cell::RefCell<Option<(S, ExpressShutdown)>>,
}

impl<H, S> ExpressApplication<H, S> {
    fn new() -> Self {
        Self { layers: Default::default(), server: Default::default() }
    }

    fn running(&self) -> bool { self.server.borrow().is_some() }

    fn listening(&self, server: S, shutdown: ExpressShutdown) -> ExpressListening<'_, S> {
        self.server.replace(Some((server, shutdown)));
        ExpressListening(&self.server)
    }
}

struct ExpressListening<'a, S>(&'a std::cell::RefCell<Option<(S, ExpressShutdown)>>);

impl<S> Drop for ExpressListening<'_, S> {
    fn drop(&mut self) { self.0.take(); }
}
`;
