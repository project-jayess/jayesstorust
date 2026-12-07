use std::cell::{BorrowError, Ref, RefCell, RefMut};
use std::sync::{
    LockResult, Mutex, MutexGuard, RwLock, RwLockReadGuard, RwLockWriteGuard, TryLockError,
    TryLockResult,
};

static TOTAL: Mutex<i16> = Mutex::new(19);
static LIMIT: RwLock<i16> = RwLock::new(9);
static WIDE: Mutex<i64> = Mutex::new(i64::MAX);

pub fn view<'a>(cell: &'a RefCell<(String, i16)>) -> Ref<'a, (String, i16)> {
    cell.borrow()
}

pub fn text(cell: &RefCell<String>) -> Result<Ref<'_, str>, BorrowError> {
    cell.try_borrow()
        .map(|guard| Ref::map(guard, String::as_str))
}

pub fn append(cell: &RefCell<Vec<u8>>) -> RefMut<'_, Vec<u8>> {
    let mut guard = cell.borrow_mut();
    guard.push(23);
    guard
}

pub fn total(add: i16) -> TryLockResult<MutexGuard<'static, i16>> {
    let mut guard = TOTAL.try_lock()?;
    *guard += add;
    Ok(guard)
}

pub fn busy() -> Result<MutexGuard<'static, i16>, TryLockError<MutexGuard<'static, i16>>> {
    let _held = TOTAL.lock().unwrap();
    TOTAL.try_lock()
}

pub fn limit() -> LockResult<RwLockReadGuard<'static, i16>> {
    LIMIT.read()
}

pub fn update_limit(enabled: bool) -> Option<RwLockWriteGuard<'static, i16>> {
    if !enabled {
        return None;
    }
    let mut guard = LIMIT.try_write().ok()?;
    *guard += 1;
    Some(guard)
}

pub fn wide() -> TryLockResult<MutexGuard<'static, i64>> {
    WIDE.try_lock()
}

pub fn reset_wide() -> TryLockResult<MutexGuard<'static, i64>> {
    let mut guard = WIDE.try_lock()?;
    *guard = 42;
    Ok(guard)
}
