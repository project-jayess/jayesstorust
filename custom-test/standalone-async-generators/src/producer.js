import { cancel, delay, whenCancelled } from "jayess:async";
import { receive } from "jayess:iterator";

class Scores {
  first = 19;

  async *points(entered, release) {
    const count = receive(yield await delay(this.first, 1), 0);
    cancel(entered);
    await whenCancelled(release);
    try {
      return "finished";
    } finally {
      yield count;
    }
  }
}

export class Round extends Scores {}
