import { emitColorParse } from "./emit-color-parse.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";

const channels = ["red", "green", "blue", "alpha"];
const tuple = `(${channels.join(", ")})`;

export function emitColor(operation, args) {
  const names = args.map((_, index) => `arg${index}`);
  const setup = args.map((argument, index) => `let ${names[index]} = ${argument};`).join(" ");
  const bad = emitThrow(`"${operation}: expected integer RGB channels in 0..255 and alpha in 0..1"`);
  const validate = `let checked = |${tuple}: (f64, f64, f64, f64)| {
    if ![red, green, blue].into_iter().all(|value| value.fract() == 0.0 && (0.0..=255.0).contains(&value))
      || !(0.0..=1.0).contains(&alpha) { ${bad} }
    ${tuple}
  };`;
  const name = operation.slice("color.".length);
  return `{ ${setup} ${validate} ${colorBody(name, names)} }`;
}

function colorBody(name, [first, second, third, fourth]) {
  const values = emitAggregate(channels);
  const from = (color) => `let ${tuple} = checked(${color}); ${values}`;
  if (name === "rgb" || name === "rgba") return from(`(${first}, ${second}, ${third}, ${fourth ?? "1.0"})`);
  if (name === "parse") return from(emitColorParse(first));
  const source = `let ${tuple} = checked(${first});`;
  if (name === "toHex") return `${source}
    std::rc::Rc::<str>::from(format!("#{:02x}{:02x}{:02x}", red as u8, green as u8, blue as u8))`;
  if (name === "withAlpha") return `${source} ${from(`(red, green, blue, ${second})`)}`;
  if (!["mix", "lighten", "darken"].includes(name)) throw new TypeError(`Unsupported color intrinsic: ${name}`);
  const mix = name === "mix";
  const target = mix ? `checked(${second})`
    : name === "lighten" ? "(255.0, 255.0, 255.0, alpha)" : "(0.0, 0.0, 0.0, alpha)";
  const interpolate = channels.map((channel, index) => {
    const value = `blend(${channel}, target.${index})`;
    return index === 3 ? value : `${value}.round()`;
  });
  return `${source}
    let target = ${target};
    let amount: f64 = ${mix ? third : second};
    if !(0.0..=1.0).contains(&amount) {
      ${emitThrow(`"color.${name}: expected an amount in 0..1"`)}
    }
    let blend = |left, right| left + (right - left) * amount;
    ${emitAggregate(interpolate)}
  `;
}
