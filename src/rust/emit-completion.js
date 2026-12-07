export function completion(returns, transfers) {
  const targets = [...transfers];
  const wrap = targets.length ? (value) => `Ok::<_, usize>(${value})` : (value) => value;
  const pattern = (value) => targets.length ? `Ok(${value})` : value;
  return {
    returns,
    fallback: wrap(returns ? "None" : "()"),
    returnValue: (value) => `return ${wrap(`Some(${value})`)};`,
    transfer(target) {
      const index = targets.indexOf(target);
      return index < 0 ? `${target.keyword} ${target.label};` : `return Err(${index});`;
    },
    arms(indent, continues, returnValue, transfer) {
      const next = continues ? "{}" : "unreachable!()";
      const lines = returns ? [
        `Ok(${pattern("Some(value)")}) => { ${returnValue("value")} },`,
        `Ok(${pattern("None")}) => ${next},`,
      ] : [`Ok(${pattern("()")}) => ${next},`];
      targets.forEach((target, index) => lines.push(`Ok(Err(${index})) => { ${transfer(target)} },`));
      if (targets.length) lines.push("Ok(Err(_)) => unreachable!(),");
      return lines.join(`\n${indent}`);
    },
  };
}
