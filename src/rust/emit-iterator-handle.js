export function emitIteratorHandle(iterator, completion = "std::rc::Rc::new(std::cell::RefCell::new(crate::JayessCompletion::Null))", root = false) {
  return `{
    let iterator: Box<dyn Iterator<Item = _>> = Box::new(${iterator});
    std::rc::Rc::new(std::cell::RefCell::new(crate::JayessIterator {
      cursor: iterator, completion: ${completion}, done: false, owns_resume_scope: ${root},
    }))
  }`;
}
