import { emitBatchItem, emitFixedBatchSnapshot } from "./emit-async-batch.js";
import { emitAggregate } from "./emit-object.js";
import { rustType } from "./value-types.js";

export const concurrentBatchOperation = "async.allSettledConcurrent";

export function emitConcurrentBatch(source, input, output) {
  if (input.kind === "sequence") {
    const item = emitBatchItem("handle", input.element, output.element, concurrentBatchOperation);
    return `{
      let handles = ${source};
      crate::jayess_local_task(async move {
        let jobs = handles.iter().cloned().map(|handle| {
          Box::pin(async move { ${item} }) as crate::JayessFuture<'_, ${rustType(output.element)}>
        }).collect();
        std::rc::Rc::new(crate::jayess_join_local(jobs).await)
      })
    }`;
  }

  const names = input.fields.map(([index]) => `settled_${index}`);
  const storage = names.map((name) => `let mut ${name} = None;`).join(" ");
  const jobs = input.fields.map(([index, type]) => {
    const item = emitBatchItem(`slots.${index}`, type, output.fields[index][1], concurrentBatchOperation);
    return `Box::pin(async { ${names[index]} = Some(${item}); }) as crate::JayessFuture<'_, ()>`;
  });
  const fields = names.map((name) => `${name}.expect("Jayess batch slot did not settle")`);
  return `{
    ${emitFixedBatchSnapshot(source, input)}
    crate::jayess_local_task(async move {
      ${storage}
      crate::jayess_join_local::<()>(vec![${jobs.join(", ")}]).await;
      ${emitAggregate(fields)}
    })
  }`;
}
