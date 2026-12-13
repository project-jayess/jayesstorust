import { base } from "./base.js";

var saved = base();

export function guarded(allowed, value = 2) {
  if (!allowed) { throw "request declined"; }
  return saved + value;
}

export function store(value) { saved = value; }

export function label(allowed, prefix) {
  return allowed ? `${prefix} ${saved}` : null;
}

export function narrow(value) { return value + 1; }

export function wide(value) { return value; }
