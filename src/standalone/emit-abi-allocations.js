export function pendingAbiAllocations() {
  return `
// Rust retains all allocations until every field converts successfully.
trait PendingAllocation {
    fn transfer(self: Box<Self>);
}

struct PendingItems<T>(Box<[T]>);

impl<T: 'static> PendingAllocation for PendingItems<T> {
    fn transfer(self: Box<Self>) { let _ = Box::into_raw(self.0); }
}

#[derive(Default)]
struct JayessPendingAllocations(Vec<Box<dyn PendingAllocation>>);

impl JayessPendingAllocations {
    fn stage_items<T: 'static>(&mut self, items: Vec<T>) -> (*mut T, usize) {
        if items.is_empty() { return (std::ptr::null_mut(), 0); }
        let mut allocation = items.into_boxed_slice();
        let descriptor = (allocation.as_mut_ptr(), allocation.len());
        self.0.push(Box::new(PendingItems(allocation)));
        descriptor
    }

    fn transfer(self) {
        for allocation in self.0 { allocation.transfer(); }
    }
}
`;
}

export function stagedAbiBuffer() {
  return `
impl JayessPendingAllocations {
    fn stage(&mut self, bytes: &[u8]) -> JayessOwnedBuffer {
        let (data, length) = self.stage_items(bytes.to_vec());
        JayessOwnedBuffer { data, length }
    }
}
`;
}

export function abiSequenceMemory() {
  return `
unsafe fn jayess_copy_items<T, Value>(data: *const T, length: usize, convert: impl FnMut(&T) -> Value) -> Vec<Value> {
    if data.is_null() || length == 0 { return Vec::new(); }
    let expected = length.checked_mul(std::mem::size_of::<T>());
    if !data.is_aligned() || expected.is_none_or(|size| size > isize::MAX as usize) {
        runtime::fault("Invalid native sequence view");
    }
    unsafe { std::slice::from_raw_parts(data, length) }.iter().map(convert).collect()
}

unsafe fn jayess_release_items<T>(data: *mut T, length: usize, mut release: impl FnMut(T)) {
    if data.is_null() { return; }
    let slice = std::ptr::slice_from_raw_parts_mut(data, length);
    for item in unsafe { Box::from_raw(slice) }.into_vec() { release(item); }
}
`;
}
