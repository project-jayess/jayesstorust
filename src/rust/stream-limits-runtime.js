export const chunkSizeRuntime = `
fn checked_chunk_size(size: f64) -> Option<usize> {
    (size > 0.0 && size < usize::MAX as f64 && size.fract() == 0.0).then_some(size as usize)
}
`;

export const byteLimitRuntime = `
fn checked_byte_limit(size: f64) -> Option<usize> {
    ((0.0..=9_007_199_254_740_991.0).contains(&size) && size < usize::MAX as f64 && size.fract() == 0.0)
        .then_some(size as usize)
}
`;
