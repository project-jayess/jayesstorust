import { isCompletionExample } from "../semantic/completion-values.js";
import { nullable } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const receiveIteratorInput = {
  ...typedIntrinsic("iterator.receive", 2, ([, shape], args, fail) => {
    if (!isCompletionExample(shape)) fail(args[1], "Iterator input examples require a supported value shape");
    return nullable(shape);
  }),
  checkArguments([suspension, shape], check, fail) {
    const syncYield = suspension.kind === "null" && suspension.generatorResume;
    const asyncYield = suspension.kind === "asyncYield" && !suspension.delegate;
    if (!syncYield && !asyncYield) {
      fail(suspension, "iterator.receive requires a direct yield expression");
    }
    suspension.readsInput = true;
    if (suspension.retainedInput) suspension.retainedInput.read = true;
    return [check(suspension), check(shape)];
  },
};
