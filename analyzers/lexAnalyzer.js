export function lexAnalyzer(input) {
  const TOKEN = [
    ["number", /\d+(\.\d+)?/y],
    ["func", /\b(sin|cos|tan|log|sqrt|round|abs|ceil|floor|max|min|func1)\b/y],
    ["constant", /\b(pi|e)\b/y],
    ["variable", /[a-zA-Z_]\w*/y],
    ["operator", /[+\-*\/^]/y],
    ["lparen", /\(/y],
    ["rparen", /\)/y],
    ["comma", /,/y],
    ["whitespace", /\s+/y],
  ];
  const tokens = [];
  let pos = 0;

  while (pos < input.length) {
    let match = null;
    for (const [type, regex] of TOKEN) {
      regex.lastIndex = pos;
      const result = regex.exec(input);
      if (result) {
        match = { type, value: result[0], position: pos };
        pos = regex.lastIndex;
        if (type !== "whitespace") tokens.push(match);
        break;
      }
    }
    if (!match)
      throw new Error(`Невідомий символ '${input[pos]}' на позиції ${pos}`);
  }
  return tokens;
}

//exports = { lexAnalyzer };
