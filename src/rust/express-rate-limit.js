export const expressRateLimitRuntime = `
struct ExpressRateLimit {
    limit: u32,
    window: std::time::Duration,
    maximum: usize,
    clients: std::collections::HashMap<Option<std::net::IpAddr>, (std::time::Instant, u32)>,
}

fn express_positive(value: f64) -> Option<u32> {
    (value.fract() == 0.0 && (1.0..=u32::MAX as f64).contains(&value)).then_some(value as u32)
}

impl ExpressRateLimit {
    fn new(limit: f64, window: f64, maximum: f64) -> Option<Self> {
        Some(Self { limit: express_positive(limit)?, window: std::time::Duration::from_millis(express_positive(window)?.into()),
            maximum: express_positive(maximum)? as usize, clients: Default::default() })
    }

    fn apply<H>(&mut self, ip: Option<std::net::IpAddr>, connection: &impl ExpressConnection<H>) {
        let now = std::time::Instant::now();
        if self.clients.len() >= self.maximum && !self.clients.contains_key(&ip) {
            self.clients.retain(|_, (end, _)| *end > now);
            if self.clients.len() >= self.maximum {
                connection.set_header("retry-after", "1");
                connection.finish(429, b"Too Many Requests");
                return;
            }
        }
        let entry = self.clients.entry(ip).or_insert((now + self.window, 0));
        if entry.0 <= now { *entry = (now + self.window, 0); }
        if entry.1 >= self.limit {
            let seconds = entry.0.saturating_duration_since(now).as_millis().div_ceil(1000).max(1);
            connection.set_header("retry-after", &seconds.to_string());
            connection.finish(429, b"Too Many Requests");
        } else {
            entry.1 += 1;
        }
    }
}
`;
