import { rustType } from "./value-types.js";

export const httpReplyGuard = `
struct DispatchReply<'a>(&'a ${rustType("httpReply")});

impl Drop for DispatchReply<'_> {
  fn drop(&mut self) {
    let (body, stream) = {
      let mut response = self.0.borrow_mut();
      response.3 = true;
      response.1.clear();
      (std::mem::take(&mut response.2), response.4.take())
    };
    drop((body, stream));
  }
}
`;
