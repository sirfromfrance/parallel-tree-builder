export class ExpressionOptimizer {
  constructor(tokens) {
    this.tokens = tokens;
    this.optimizations = [];
  }

  static normalizeSubtractions(tokens) {
    const result = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === "operator" && t.value === "-") {
        result.push({ type: "operator", value: "+" });
        const next = tokens[i + 1];
        result.push({
          type: next.type,
          value:
            next.type === "variable" || next.type === "number"
              ? "-" + next.value
              : next.value,
        });
        i++;
      } else {
        result.push(t);
      }
    }
    return result;
  }

  optimize() {
    let changed = true;
    let iterations = 0;
    const maxIterations = 20;

    while (changed && iterations < maxIterations) {
      changed = false;
      changed |= this.handleUnaryMinus();
      changed |= this.removeMultiplyByZero();
      changed |= this.removeAddSubtractZero();
      changed |= this.removeConsecutiveOperands();
      changed |= this.removeMultiplyDivideByOne();
      changed |= this.handleDivisionByZero();
      changed |= this.evaluateConstants();
      changed |= this.removeUnnecessaryParentheses();
      changed |= this.handleZeroMinusX();
      iterations++;
    }

    this.transformChains();
    this.checkForErrors();
  }

  removeConsecutiveOperands() {
    let changed = false;
    let i = 0;

    while (i < this.tokens.length - 1) {
      const curr = this.tokens[i];
      const next = this.tokens[i + 1];

      // Якщо два операнди підряд без оператора між ними
      if (
        (curr.type === "number" ||
          curr.type === "variable" ||
          curr.type === "constant") &&
        (next.type === "number" ||
          next.type === "variable" ||
          next.type === "constant")
      ) {
        // Якщо перший нуль, видаляємо його
        if (curr.type === "number" && parseFloat(curr.value) === 0) {
          this.optimizations.push(`Видалено зайвий 0 перед ${next.value}`);
          this.tokens.splice(i, 1);
          changed = true;
          continue;
        }
        // Якщо другий  нуль, видаляємо його
        if (next.type === "number" && parseFloat(next.value) === 0) {
          this.optimizations.push(`Видалено зайвий 0 після ${curr.value}`);
          this.tokens.splice(i + 1, 1);
          changed = true;
          continue;
        }
      }
      i++;
    }

    return changed;
  }

  checkForErrors() {
    for (let token of this.tokens) {
      if (token.type === "error") {
        throw new Error("Вираз містить ділення на нуль");
      }
    }
  }

  handleZeroMinusX() {
    let changed = false;
    for (let i = 0; i < this.tokens.length - 2; i++) {
      const curr = this.tokens[i];
      const op = this.tokens[i + 1];
      const next = this.tokens[i + 2];

      if (
        curr.type === "number" &&
        parseFloat(curr.value) === 0 &&
        op.type === "operator" &&
        op.value === "-" &&
        (next.type === "number" ||
          next.type === "variable" ||
          next.type === "constant")
      ) {
        this.tokens.splice(
          i,
          3,
          { type: "operator", value: "-" },
          { type: "lparen", value: "(" },
          next,
          { type: "rparen", value: ")" }
        );
        this.optimizations.push(`0 - ${next.value} -> -(${next.value})`);
        changed = true;
        i += 3;
      }
    }
    return changed;
  }

  handleUnaryMinus() {
    let changed = false;
    for (let i = 0; i < this.tokens.length; i++) {
      if (this.tokens[i].type === "operator" && this.tokens[i].value === "-") {
        const prevToken = i > 0 ? this.tokens[i - 1] : null;
        const isUnary =
          i === 0 ||
          prevToken.type === "lparen" ||
          prevToken.type === "operator" ||
          prevToken.type === "comma";

        if (isUnary && i + 1 < this.tokens.length) {
          this.tokens.splice(i, 0, { type: "number", value: "0" });
          this.optimizations.push(
            `Унарний мінус: додано 0 перед '-' на позиції ${i}`
          );
          changed = true;
          i++;
        }
      }
    }
    return changed;
  }

  removeMultiplyDivideByOne() {
    let changed = false;
    let i = 0;
    while (i < this.tokens.length - 2) {
      const curr = this.tokens[i];
      const op = this.tokens[i + 1];
      const next = this.tokens[i + 2];

      if (op.type === "operator" && (op.value === "*" || op.value === "/")) {
        if (next.type === "number" && parseFloat(next.value) === 1) {
          this.optimizations.push(`Видалено ${op.value}1 після ${curr.value}`);
          this.tokens.splice(i + 1, 2);
          changed = true;
          continue;
        }
        if (
          curr.type === "number" &&
          parseFloat(curr.value) === 1 &&
          op.value === "*"
        ) {
          this.optimizations.push(`Видалено 1* перед ${next.value}`);
          this.tokens.splice(i, 2);
          changed = true;
          continue;
        }
      }
      i++;
    }
    return changed;
  }

  removeMultiplyByZero() {
    let changed = false;
    let i = 0;

    while (i < this.tokens.length - 2) {
      const curr = this.tokens[i];
      const op = this.tokens[i + 1];
      const next = this.tokens[i + 2];

      if (op.type !== "operator" || op.value !== "*") {
        i++;
        continue;
      }

      const currIsZero = curr.type === "number" && parseFloat(curr.value) === 0;
      const nextIsZero = next.type === "number" && parseFloat(next.value) === 0;

      if (!currIsZero && !nextIsZero) {
        i++;
        continue;
      }

      if (currIsZero) {
        let end = i + 3;

        // Якщо після 0* йде дужка, знаходимо її кінець
        if (next.type === "lparen") {
          let depth = 1;
          let j = i + 3;
          while (j < this.tokens.length && depth > 0) {
            if (this.tokens[j].type === "lparen") depth++;
            if (this.tokens[j].type === "rparen") depth--;
            j++;
          }
          end = j;
        }

        const removed = this.tokens
          .slice(i, end)
          .map((t) => t.value)
          .join("");
        this.optimizations.push(`Множення на 0: ${removed} → 0`);
        this.tokens.splice(i, end - i, { type: "number", value: "0" });
        changed = true;
        continue;
      }

      if (nextIsZero) {
        if (
          curr.type === "number" ||
          curr.type === "variable" ||
          curr.type === "constant"
        ) {
          const removed = curr.value + "*" + next.value;
          this.optimizations.push(`Множення на 0: ${removed} -> 0`);
          this.tokens.splice(i, 3, { type: "number", value: "0" });
          changed = true;
          continue;
        }
      }

      i++;
    }

    return changed;
  }
  removeAddSubtractZero() {
    let changed = false;
    let i = 0;

    while (i < this.tokens.length - 2) {
      const curr = this.tokens[i];
      const op = this.tokens[i + 1];
      const next = this.tokens[i + 2];

      if (op.type === "operator" && (op.value === "+" || op.value === "-")) {
        // Видаляємо +0 або -0
        if (next.type === "number" && parseFloat(next.value) === 0) {
          this.optimizations.push(`Видалено ${op.value}0 після ${curr.value}`);
          this.tokens.splice(i + 1, 2);
          changed = true;
          continue;
        }

        // Видаляємо 0+
        if (
          curr.type === "number" &&
          parseFloat(curr.value) === 0 &&
          op.value === "+"
        ) {
          this.optimizations.push(`Видалено 0+ перед ${next.value}`);
          this.tokens.splice(i, 2);
          changed = true;
          continue;
        }
      }
      i++;
    }

    while (
      this.tokens.length > 1 &&
      this.tokens[0].type === "number" &&
      parseFloat(this.tokens[0].value) === 0 &&
      this.tokens[1].type !== "operator"
    ) {
      this.optimizations.push(`Видалено  0 на початку`);
      this.tokens.splice(0, 1);
      changed = true;
    }

    return changed;
  }

  handleDivisionByZero() {
    let changed = false;
    let i = 0;

    while (i < this.tokens.length - 2) {
      const curr = this.tokens[i];
      const op = this.tokens[i + 1];
      const next = this.tokens[i + 2];

      if (
        op.type === "operator" &&
        op.value === "/" &&
        next.type === "number" &&
        parseFloat(next.value) === 0
      ) {
        let start = i;
        while (
          start > 0 &&
          this.tokens[start - 1].type === "operator" &&
          (this.tokens[start - 1].value === "*" ||
            this.tokens[start - 1].value === "/")
        ) {
          start -= 2;
        }

        const removedExpr = this.tokens
          .slice(start, i + 3)
          .map((t) => t.value)
          .join("");
        this.optimizations.push(`Ділення на 0 "${removedExpr}"`);

        this.tokens.splice(start, i + 3 - start, {
          type: "error",
          value: "ERROR_DIV_0",
        });
        changed = true;
        i = start;
        continue;
      }

      if (
        op.type === "operator" &&
        op.value === "/" &&
        curr.type === "number" &&
        parseFloat(curr.value) === 0
      ) {
        this.optimizations.push(`Ділення 0 на ${next.value}: результат 0`);
        this.tokens.splice(i, 3, { type: "number", value: "0" });
        changed = true;
        continue;
      }

      i++;
    }
    return changed;
  }

  evaluateConstants() {
    let changed = false;
    let i = 0;

    while (i < this.tokens.length - 2) {
      const curr = this.tokens[i];
      const op = this.tokens[i + 1];
      const next = this.tokens[i + 2];

      if (
        curr.type === "number" &&
        op.type === "operator" &&
        next.type === "number"
      ) {
        const a = parseFloat(curr.value);
        const b = parseFloat(next.value);
        let result;

        switch (op.value) {
          case "+":
            result = a + b;
            break;
          case "-":
            result = a - b;
            break;
          case "*":
            result = a * b;
            break;
          case "/":
            result = b !== 0 ? a / b : null;
            break;
          case "^":
            result = Math.pow(a, b);
            break;
          default:
            result = null;
        }

        if (result !== null) {
          const formattedResult = Number.isInteger(result)
            ? result.toString()
            : result.toFixed(6).replace(/\.?0+$/, "");
          this.optimizations.push(
            `Обчислено: ${a}${op.value}${b} = ${formattedResult}`
          );
          this.tokens.splice(i, 3, { type: "number", value: formattedResult });
          changed = true;
          continue;
        }
      }
      i++;
    }
    return changed;
  }

  removeUnnecessaryParentheses() {
    let changed = false;
    let i = 0;

    while (i < this.tokens.length) {
      if (
        this.tokens[i].type === "lparen" &&
        i + 2 < this.tokens.length &&
        this.tokens[i + 2].type === "rparen"
      ) {
        const inner = this.tokens[i + 1];
        if (
          inner.type === "number" ||
          inner.type === "variable" ||
          inner.type === "constant"
        ) {
          this.optimizations.push(
            `Видалено зайві дужки навколо ${inner.value}`
          );
          this.tokens.splice(i, 3, inner);
          changed = true;
          continue;
        }
      }
      i++;
    }
    return changed;
  }

  transformChains() {
    let i = 0;
    while (i < this.tokens.length) {
      // Ланцюжки віднімання
      if (
        i > 0 &&
        this.tokens[i].type === "operator" &&
        this.tokens[i].value === "-"
      ) {
        let chainStart = i - 1;
        let chainLength = 0;
        let j = i;

        while (
          j + 1 < this.tokens.length &&
          this.tokens[j].type === "operator" &&
          this.tokens[j].value === "-"
        ) {
          chainLength++;
          j += 2;
        }

        if (chainLength >= 2) {
          const operands = [this.tokens[chainStart]];
          for (let k = 0; k < chainLength; k++) {
            operands.push(this.tokens[chainStart + 2 + k * 2]);
          }

          const newTokens = [
            operands[0],
            { type: "operator", value: "-" },
            { type: "lparen", value: "(" },
          ];

          for (let k = 1; k < operands.length; k++) {
            if (k > 1) newTokens.push({ type: "operator", value: "+" });
            newTokens.push(operands[k]);
          }
          newTokens.push({ type: "rparen", value: ")" });

          this.tokens.splice(chainStart, 1 + chainLength * 2, ...newTokens);
          this.optimizations.push(
            `Трансформовано ланцюжок віднімання (${chainLength + 1} операндів)`
          );
          continue;
        }
      }

      // Ланцюжки ділення
      if (
        i > 0 &&
        this.tokens[i].type === "operator" &&
        this.tokens[i].value === "/"
      ) {
        let chainStart = i - 1;
        let chainLength = 0;
        let j = i;

        while (
          j + 1 < this.tokens.length &&
          this.tokens[j].type === "operator" &&
          this.tokens[j].value === "/"
        ) {
          chainLength++;
          j += 2;
        }

        if (chainLength >= 2) {
          const operands = [this.tokens[chainStart]];
          for (let k = 0; k < chainLength; k++) {
            operands.push(this.tokens[chainStart + 2 + k * 2]);
          }

          const newTokens = [
            operands[0],
            { type: "operator", value: "/" },
            { type: "lparen", value: "(" },
          ];

          for (let k = 1; k < operands.length; k++) {
            if (k > 1) newTokens.push({ type: "operator", value: "*" });
            newTokens.push(operands[k]);
          }
          newTokens.push({ type: "rparen", value: ")" });

          this.tokens.splice(chainStart, 1 + chainLength * 2, ...newTokens);
          this.optimizations.push(
            `Трансформовано ланцюжок ділення (${chainLength + 1} операндів)`
          );
          continue;
        }
      }

      i++;
    }
  }
}
