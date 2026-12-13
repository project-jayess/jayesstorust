import { mix, parse } from "jayess:color";
import { millis } from "jayess:time";
import { isFinite } from "jayess:number";

export class ColorTransition {
  from = "";
  to = "";
  start = 0;
  duration = 0;

  constructor(value = "#000", duration = 0) {
    if (!isFinite(duration) || duration < 0) { throw "transitionMs must be finite and nonnegative"; }
    this.from = value;
    this.to = value;
    this.start = millis();
    this.duration = duration;
  }

  active() {
    return this.from !== this.to;
  }

  retarget(value) {
    const now = millis();
    if (this.to !== value) {
      this.from = this.sample(now);
      this.to = value;
      this.start = now;
    }
    return this.sample(now);
  }

  sample(now = millis()) {
    const elapsed = now - this.start;
    if (!this.active() || elapsed >= this.duration) {
      this.from = this.to;
      return this.to;
    }
    if (elapsed <= 0) { return this.from; }
    const color = mix(parse(this.from), parse(this.to), elapsed / this.duration);
    return `rgba(${color.red},${color.green},${color.blue},${color.alpha})`;
  }
}
