export function syntaxAnalyzer(tokens) {
  const State = {
    START: "START",
    EXPECT_OPERAND: "EXPECT_OPERAND",
    AFTER_OPERAND: "AFTER_OPERAND",
    AFTER_OPERATOR: "AFTER_OPERATOR",
    AFTER_FUNC: "AFTER_FUNC",
    IN_FUNC_ARGS: "IN_FUNC_ARGS",
    AFTER_LPAREN: "AFTER_LPAREN",
  };

  class Node {
    constructor(type, value, left = [], right = []) {
      this.type = type;
      this.value = value;
      this.left = left;
      this.right = right;
    }
  }

  const errors = [];
  const parenStack = [];
  let state = State.START;
  let pos = 0;
  const nodeStack = [];

  const current = () => (pos < tokens.length ? tokens[pos] : null);
  const prev = () => (pos > 0 ? tokens[pos - 1] : null);
  const addError = (msg, token = current()) => {
    if (token) {
      errors.push({ position: token.position, message: msg });
    } else {
      errors.push({
        position: tokens[tokens.length - 1]?.position || 0,
        message: msg,
      });
    }
  };

  const isOperand = (t) =>
    t && ["number", "variable", "constant"].includes(t.type);
  const isUnary = (t) =>
    t && t.type === "operator" && ["+", "-"].includes(t.value);

  while (pos < tokens.length) {
    const token = current();

    switch (state) {
      case State.START:
        if (isOperand(token)) {
          nodeStack.push(new Node(token.type, token.value));
          state = State.AFTER_OPERAND;
        } else if (token.type === "func") {
          state = State.AFTER_FUNC;
        } else if (token.type === "lparen") {
          parenStack.push(token.position);
          state = State.AFTER_LPAREN;
        } else if (isUnary(token)) {
          state = State.AFTER_OPERATOR;
        } else if (token.type === "operator") {
          addError(`Вираз не може починатись з оператора '${token.value}'`);
          state = State.AFTER_OPERATOR;
        } else if (token.type === "rparen") {
          addError("Неочікувана закриваюча дужка на початку виразу");
        }
        break;

      case State.AFTER_OPERAND:
        if (token.type === "operator") {
          state = State.AFTER_OPERATOR;
        } else if (token.type === "rparen") {
          if (parenStack.length === 0) {
            addError("Закриваюча дужка не має парної відкриваючої");
          } else {
            parenStack.pop();
          }
        } else if (token.type === "lparen") {
          addError("Пропущено оператор перед дужкою");
          parenStack.push(token.position);
          state = State.AFTER_LPAREN;
        } else if (token.type === "comma") {
          state = State.EXPECT_OPERAND;
        } else if (isOperand(token) || token.type === "func") {
          addError("Пропущено оператор між операндами");
          state =
            token.type === "func" ? State.AFTER_FUNC : State.AFTER_OPERAND;
        }
        break;

      case State.AFTER_OPERATOR:
        if (isOperand(token)) {
          nodeStack.push(new Node(token.type, token.value));
          state = State.AFTER_OPERAND;
        } else if (token.type === "func") {
          state = State.AFTER_FUNC;
        } else if (token.type === "lparen") {
          parenStack.push(token.position);
          state = State.AFTER_LPAREN;
        } else if (isUnary(token)) {
        } else if (token.type === "operator") {
          addError(`Подвійний оператор '${prev().value}' та '${token.value}'`);
        } else if (token.type === "rparen") {
          addError(`Закриваюча дужка після оператора '${prev().value}'`);
          if (parenStack.length > 0) parenStack.pop();
          state = State.AFTER_OPERAND;
        }
        break;

      case State.AFTER_FUNC:
        if (token.type === "lparen") {
          const args = [];

          parenStack.push(token.position);
          state = State.IN_FUNC_ARGS;
        } else {
          addError(`Очікувалась '(' після функції '${prev().value}'`);
        }
        break;

      case State.IN_FUNC_ARGS:
        if (isOperand(token)) {
          nodeStack.push(new Node(token.type, token.value));
          state = State.AFTER_OPERAND;
        } else if (token.type === "func") {
          state = State.AFTER_FUNC;
        } else if (token.type === "lparen") {
          parenStack.push(token.position);
          state = State.AFTER_LPAREN;
        } else if (isUnary(token)) {
          state = State.AFTER_OPERATOR;
        } else if (token.type === "comma") {
          const p = prev();
          if (!p || (!isOperand(p) && p.type !== "rparen")) {
            addError("Кома без попереднього аргументу у функції");
          }
          state = State.EXPECT_OPERAND;
        } else if (token.type === "rparen") {
          if (parenStack.length > 0) parenStack.pop();
          state = State.AFTER_OPERAND;
        }
        break;

      case State.AFTER_LPAREN:
        if (isOperand(token)) {
          nodeStack.push(new Node(token.type, token.value));
          state = State.AFTER_OPERAND;
        } else if (token.type === "func") {
          state = State.AFTER_FUNC;
        } else if (token.type === "lparen") {
          parenStack.push(token.position);
        } else if (isUnary(token)) {
          state = State.AFTER_OPERATOR;
        } else if (
          token.type === "operator" &&
          ["^", "*", "/"].includes(token.value)
        ) {
          addError(`Оператор '${token.value}' після відкритої дужки`);
          state = State.AFTER_OPERATOR;
        } else if (token.type === "rparen") {
          const p = prev();
          if (
            p &&
            p.type === "lparen" &&
            pos >= 2 &&
            tokens[pos - 2].type !== "func"
          ) {
            addError("Порожні дужки не дозволені");
          }
          if (parenStack.length > 0) parenStack.pop();
          state = State.AFTER_OPERAND;
        }
        break;
      case State.EXPECT_OPERAND:
        if (isOperand(token)) {
          nodeStack.push(new Node(token.type, token.value));
          state = State.AFTER_OPERAND;
        } else if (token.type === "func") {
          state = State.AFTER_FUNC;
        } else if (token.type === "lparen") {
          parenStack.push(token.position);
          state = State.AFTER_LPAREN;
        } else if (isUnary(token)) {
          state = State.AFTER_OPERATOR;
        } else {
          addError("Очікувався аргумент після коми у функції");
        }
        break;
    }
    pos++;
  }

  if (state === State.AFTER_OPERATOR) {
    addError("Вираз не може закінчуватись оператором");
  } else if (state === State.AFTER_FUNC) {
    addError("Функція без дужок");
  }

  parenStack.forEach((p) => {
    errors.push({ position: p, message: `Незакрита дужка` });
  });
  // if (!syntax.valid) {
  //   console.error("Помилки синтаксису:");
  //   syntax.errors.forEach((e) =>
  //     console.error(`позиція ${e.position}: ${e.message}`)
  //   );
  //   process.exit(1);
  // }

  return {
    valid: errors.length === 0,
    errors: errors.sort((a, b) => a.position - b.position),
  };
}
