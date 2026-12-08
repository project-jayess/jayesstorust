import { collectionItems } from "../semantic/collection-member.js";
import { arrayType, joinTypes, recordType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { workerOperation } from "./worker-operation.js";
import { joinThrows } from "../semantic/local-exceptions.js";

const worker = workerOperation("workqueue.run", "threadHandle");
const jobs = (list, fail) => {
  if (list.kind !== "array") fail(list, "workqueue.runAll requires an array literal of jobs");
  return list.elements.map((job) => {
    const fields = job.kind === "record" && new Map(job.fields.map(({ key, value }) => [key.name, value]));
    if (job.fields?.length !== 2 || !fields?.has("callback") || !fields.has("args")) {
      fail(job, "Each workqueue job requires callback and args fields");
    }
    return { job, pair: [fields.get("callback"), fields.get("args")] };
  });
};

const runAll = {
  parameterTypes: ["any"],
  checkArguments([list], check, fail) {
    list.type = arrayType(jobs(list, fail).map(({ job, pair }) => {
      const [callback, args] = worker.checkArguments(pair, check, fail);
      job.type = recordType(job.fields.map(({ key }) => [key.name, key.name === "callback" ? callback : args]));
      return job.type;
    }));
    return [list.type];
  },
  resolveIntrinsic(_, [list], fail) {
    const batch = jobs(list, fail).map(({ pair }) => ({
      ...worker.resolveIntrinsic(null, pair, fail), input: pair[1],
    }));
    return {
      intrinsic: "workqueue.runAll",
      workerBatch: batch,
      returnType: arrayType(batch.map(({ returnType }) => returnType)),
      checkWorker: () => batch.forEach((job) => job.checkWorker()),
    };
  },
};

const joinAll = typedIntrinsic("workqueue.joinAll", 1, ([type], [arg], fail) => {
  const handles = collectionItems(type)?.flatMap(valueAlternatives);
  if (!handles || handles.some((handle) => handle?.kind !== "threadHandle")) {
    fail(arg, "workqueue.joinAll requires an array of thread handles");
  }
  return sequenceType(joinTypes(handles.map((handle) => handle.result)));
}, ([type]) => joinThrows(...collectionItems(type).flatMap(valueAlternatives).map((handle) => handle.throws)));

export const workqueueBuiltins = new Map([["run", worker], ["runAll", runAll], ["joinAll", joinAll]]);
