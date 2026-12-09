export const httpStreamSource = `
type JayessHttpRead = Box<dyn FnMut(&mut [u8], &std::sync::atomic::AtomicBool) -> std::io::Result<usize> + Send>;
type JayessHttpChunkFuture = std::pin::Pin<Box<dyn std::future::Future<Output = Option<Vec<u8>>>>>;

pub(crate) enum JayessHttpSource {
    Native(JayessHttpRead),
    Local(Box<dyn Fn() -> JayessHttpChunkFuture>),
}

impl JayessHttpSource {
    fn reader(mut source: impl std::io::Read + Send + 'static) -> Self {
        Self::Native(Box::new(move |buffer, _| source.read(buffer)))
    }
}
`;
