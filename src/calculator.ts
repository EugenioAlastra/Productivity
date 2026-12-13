export function calculateExpression(input: string) {
  const source = input
    .replace(/,/g, ".")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");
  let index = 0;

  const skip = () => {
    while (/\s/.test(source[index] ?? "")) index += 1;
  };
  const expression = (): number => {
    let value = term();
    skip();
    while (source[index] === "+" || source[index] === "-") {
      const operator = source[index++];
      const right = term();
      value = operator === "+" ? value + right : value - right;
      skip();
    }
    return value;
  };
  const term = (): number => {
    let value = factor();
    skip();
    while (source[index] === "*" || source[index] === "/") {
      const operator = source[index++];
      const right = factor();
      if (operator === "/" && right === 0) throw new Error("division-by-zero");
      value = operator === "*" ? value * right : value / right;
      skip();
    }
    return value;
  };
  const factor = (): number => {
    skip();
    let sign = 1;
    while (source[index] === "+" || source[index] === "-") {
      if (source[index++] === "-") sign *= -1;
      skip();
    }
    let value: number;
    if (source[index] === "(") {
      index += 1;
      value = expression();
      skip();
      if (source[index] !== ")") throw new Error("missing-parenthesis");
      index += 1;
    } else {
      const match = source.slice(index).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if (!match) throw new Error("number-expected");
      value = Number(match[0]);
      index += match[0].length;
    }
    skip();
    while (source[index] === "%") {
      value /= 100;
      index += 1;
      skip();
    }
    return sign * value;
  };

  if (!source.trim()) throw new Error("empty-expression");
  const result = expression();
  skip();
  if (index !== source.length || !Number.isFinite(result))
    throw new Error("invalid-expression");
  return result;
}
