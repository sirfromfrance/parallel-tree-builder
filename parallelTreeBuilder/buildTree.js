import { TreeNode } from "./TreeNode.js";

export class ParallelTreeBuilder {
  static collectOperands(node, operator) {
    if (!node) return [];
    if (node.type === "operator" && node.value === operator) {
      return [
        ...ParallelTreeBuilder.collectOperands(node.left, operator),
        ...ParallelTreeBuilder.collectOperands(node.right, operator),
      ];
    }
    return [node];
  }

  buildBalancedTree(nodes) {
    if (nodes.length === 1) return nodes[0];

    const next = [];

    for (let i = 0; i < nodes.length; i += 2) {
      if (i + 1 < nodes.length) {
        const parent = new TreeNode("+", nodes[i], nodes[i + 1]);
        next.push(parent);
      } else {
        next.push(nodes[i]);
      }
    }

    return this.buildBalancedTree(next);
  }

  static buildBalanced(operator, operands) {
    if (operands.length === 1) return operands[0];
    if (operands.length === 2) {
      const n = new TreeNode(operator, "operator");
      n.left = operands[0];
      n.right = operands[1];
      return n;
    }

    const mid = Math.floor(operands.length / 2);
    const left = ParallelTreeBuilder.buildBalanced(
      operator,
      operands.slice(0, mid)
    );
    const right = ParallelTreeBuilder.buildBalanced(
      operator,
      operands.slice(mid)
    );

    const root = new TreeNode(operator, "operator");
    root.left = left;
    root.right = right;
    return root;
  }

  static transform(node) {
    if (!node) return null;

    node.left = ParallelTreeBuilder.transform(node.left);
    node.right = ParallelTreeBuilder.transform(node.right);

    if (
      node.type === "operator" &&
      (node.value === "+" || node.value === "*")
    ) {
      const operands = ParallelTreeBuilder.collectOperands(node, node.value);
      if (operands.length > 2) {
        return ParallelTreeBuilder.buildBalanced(node.value, operands);
      }
    }

    return node;
  }
}

export function printAsciiTree(node, prefix = "", isLeft = null) {
  if (!node) return;

  if (node.right) {
    printAsciiTree(
      node.right,
      prefix + (isLeft === true ? "│   " : "    "),
      false
    );
  }

  let connector = "";
  if (isLeft === null) {
    connector = "";
  } else if (isLeft) {
    connector = "└── "; // Ліва гілка
  } else {
    connector = "┌── "; // Права гілка
  }

  console.log(prefix + connector + node.value);

  if (node.left) {
    printAsciiTree(
      node.left,
      prefix + (isLeft === false ? "│   " : "    "),
      true
    );
  }
}

export function getParallelLevels(root) {
  if (!root) return {};

  const levels = {};
  const queue = [{ node: root, depth: 0 }];

  while (queue.length > 0) {
    const { node, depth } = queue.shift();

    if (node.type === "operator" || node.type === "function") {
      if (!levels[depth]) levels[depth] = [];
      levels[depth].push(node.value);
    }

    if (node.left) queue.push({ node: node.left, depth: depth + 1 });
    if (node.right) queue.push({ node: node.right, depth: depth + 1 });
  }

  return levels;
}

export class TreeBuilder {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  parse() {
    return this.parseExpression();
  }

  parseExpression() {
    return this.parseAddSub();
  }

  parseAddSub() {
    let node = this.parseMulDiv();

    while (
      this.pos < this.tokens.length &&
      this.tokens[this.pos].type === "operator" &&
      (this.tokens[this.pos].value === "+" ||
        this.tokens[this.pos].value === "-")
    ) {
      const op = this.tokens[this.pos++];
      const right = this.parseMulDiv();
      const newNode = new TreeNode(op.value, "operator");
      newNode.left = node;
      newNode.right = right;
      node = newNode;
    }

    return node;
  }

  parseMulDiv() {
    let node = this.parsePower();

    while (
      this.pos < this.tokens.length &&
      this.tokens[this.pos].type === "operator" &&
      (this.tokens[this.pos].value === "*" ||
        this.tokens[this.pos].value === "/")
    ) {
      const op = this.tokens[this.pos++];
      const right = this.parsePower();
      const newNode = new TreeNode(op.value, "operator");
      newNode.left = node;
      newNode.right = right;
      node = newNode;
    }

    return node;
  }

  parsePower() {
    let node = this.parsePrimary();

    if (
      this.pos < this.tokens.length &&
      this.tokens[this.pos].type === "operator" &&
      this.tokens[this.pos].value === "^"
    ) {
      const op = this.tokens[this.pos++];
      const right = this.parsePower();
      const newNode = new TreeNode(op.value, "operator");
      newNode.left = node;
      newNode.right = right;
      node = newNode;
    }

    return node;
  }

  parsePrimary() {
    const token = this.tokens[this.pos];

    if (
      token.type === "number" ||
      token.type === "variable" ||
      token.type === "constant"
    ) {
      this.pos++;
      return new TreeNode(token.value, "operand");
    }
    if (token.type === "operator" && token.value === "-") {
      this.pos++;
      let right = this.parsePrimary();
      let node = new TreeNode("-", "operator");
      node.left = new TreeNode("0", "operand");
      node.right = right;
      return node;
    }

    if (token.type === "func") {
      const funcName = token.value;
      this.pos++;
      if (this.tokens[this.pos].type === "lparen") {
        this.pos++;
        const arg = this.parseExpression();
        if (this.tokens[this.pos].type === "rparen") {
          this.pos++;
        }
        const node = new TreeNode(funcName, "function");
        node.left = arg;
        return node;
      }
    }

    if (token.type === "lparen") {
      this.pos++;
      const node = this.parseExpression();
      if (this.tokens[this.pos].type === "rparen") {
        this.pos++;
      }
      return node;
    }

    throw new Error(`Неочікуваний токен: ${token.value}`);
  }
}
