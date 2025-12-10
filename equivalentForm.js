export class EquivalenceGenerator {
  constructor({ maxForms = 200 } = {}) {
    this.maxForms = maxForms;
  }

  generateAll(
    ast,
    rules = {
      commutative: true,
      associative: true,
      distributive: true,
      expandBrackets: true,
    }
  ) {
    if (!ast) return [];

    const seen = new Set();
    const results = [];
    const queue = [];

    const startCanon = this.canonical(ast);
    seen.add(startCanon);
    results.push(ast);
    queue.push(ast);

    while (queue.length > 0 && results.length < this.maxForms) {
      const current = queue.shift();

      const neighbors = this.generateNeighbors(current, rules);

      for (const n of neighbors) {
        const canon = this.canonical(n);
        if (!seen.has(canon)) {
          seen.add(canon);
          results.push(n);
          queue.push(n);
          if (results.length >= this.maxForms) break;
        }
      }
    }

    return results.map((tree) => ({ expr: this.toExpr(tree), tree }));
  }

  generateNeighbors(root, rules) {
    const neighbors = [];
    const paths = this.collectPaths(root);

    for (const path of paths) {
      const node = this.getNodeAt(root, path);
      if (!node) continue;

      if (
        rules.commutative &&
        node.type === "operator" &&
        (node.value === "+" || node.value === "*")
      ) {
        const swapped = this.clone(root);
        const target = this.getNodeAt(swapped, path);
        const tmp = target.left;
        target.left = target.right;
        target.right = tmp;
        neighbors.push(swapped);
      }

      if (
        rules.associative &&
        node.type === "operator" &&
        (node.value === "+" || node.value === "*")
      ) {
        if (node.left?.type === "operator" && node.left.value === node.value) {
          const swapped = this.clone(root);
          const target = this.getNodeAt(swapped, path);
          const L1 = this.clone(target.left.left);
          const L2 = this.clone(target.left.right);
          const R = this.clone(target.right);
          target.left = L1;
          target.right = {
            type: "operator",
            value: target.value,
            left: L2,
            right: R,
          };
          neighbors.push(swapped);
        }

        if (
          node.right?.type === "operator" &&
          node.right.value === node.value
        ) {
          const swapped = this.clone(root);
          const target = this.getNodeAt(swapped, path);
          const L = this.clone(target.left);
          const R1 = this.clone(target.right.left);
          const R2 = this.clone(target.right.right);
          target.left = {
            type: "operator",
            value: target.value,
            left: L,
            right: R1,
          };
          target.right = R2;
          neighbors.push(swapped);
        }
      }

      if (rules.distributive || rules.expandBrackets) {
        if (
          node.type === "operator" &&
          node.value === "*" &&
          node.right?.type === "operator" &&
          node.right.value === "+"
        ) {
          const swapped = this.clone(root);
          const target = this.getNodeAt(swapped, path);
          const A = this.clone(target.left);
          const B = this.clone(target.right.left);
          const C = this.clone(target.right.right);
          target.type = "operator";
          target.value = "+";
          target.left = { type: "operator", value: "*", left: A, right: B };
          target.right = {
            type: "operator",
            value: "*",
            left: this.clone(A),
            right: C,
          };
          neighbors.push(swapped);
        }

        if (
          node.type === "operator" &&
          node.value === "*" &&
          node.left?.type === "operator" &&
          node.left.value === "+"
        ) {
          const swapped = this.clone(root);
          const target = this.getNodeAt(swapped, path);
          const A = this.clone(target.left.left);
          const B = this.clone(target.left.right);
          const C = this.clone(target.right);
          target.type = "operator";
          target.value = "+";
          target.left = { type: "operator", value: "*", left: A, right: C };
          target.right = {
            type: "operator",
            value: "*",
            left: B,
            right: this.clone(C),
          };
          neighbors.push(swapped);
        }
      }
    }

    return neighbors;
  }

  collectPaths(root) {
    const paths = [];
    const walk = (node, path) => {
      if (!node) return;
      paths.push([...path]);
      if (node.left) walk(node.left, [...path, "left"]);
      if (node.right) walk(node.right, [...path, "right"]);
    };
    walk(root, []);
    return paths;
  }

  getNodeAt(root, path) {
    let cur = root;
    for (const p of path) {
      if (!cur) return null;
      cur = cur[p];
    }
    return cur;
  }

  clone(node) {
    if (!node) return null;
    return {
      type: node.type,
      value: node.value,
      left: node.left ? this.clone(node.left) : null,
      right: node.right ? this.clone(node.right) : null,
    };
  }

  canonical(node) {
    if (!node) return "";
    if (node.type === "operand" || node.type === "variable") return node.value;

    if (node.type === "operator") {
      const left = this.canonical(node.left);
      const right = this.canonical(node.right);

      return `(${left} ${node.value} ${right})`;
    }

    return "";
  }

  collectOperandsFlatten(node, operator) {
    if (!node) return [];
    if (node.type === "operator" && node.value === operator) {
      return [
        ...this.collectOperandsFlatten(node.left, operator),
        ...this.collectOperandsFlatten(node.right, operator),
      ];
    }
    return [node];
  }

  toExpr(node) {
    if (!node) return "";
    if (
      node.type === "operand" ||
      node.type === "variable" ||
      node.type === "number" ||
      node.type === "constant"
    ) {
      return String(node.value);
    }
    if (node.type === "function") {
      return `${node.value}(${this.toExpr(node.left)})`;
    }
    if (node.type === "operator") {
      const l = this.toExpr(node.left);
      const r = this.toExpr(node.right);
      return `(${l} ${node.value} ${r})`;
    }
    return "";
  }
}
