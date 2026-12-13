import { whenCancelled } from "jayess:async";
import { get, set } from "jayess:bytes";
import { currentId } from "jayess:thread";

export function sum(data) {
  const result = data.start + get(data.buffer, 0);
  set(data.buffer, 0, 0);
  return { result, worker: currentId() };
}

export function reject(reason) { throw reason; }

export async function signal(token) {
  return await whenCancelled(token);
}

export async function rejectTask(value) { throw value; }
