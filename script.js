import { lexAnalyzer } from "./analyzers/lexAnalyzer.js";
import { syntaxAnalyzer } from "./analyzers/syntaxAnalyzer.js";
import { ExpressionOptimizer } from "./parallelTreeBuilder/optimizeTree.js";
import {
  ParallelTreeBuilder,
  TreeBuilder,
  printAsciiTree,
  getParallelLevels,
} from "./parallelTreeBuilder/buildTree.js";
import { VectorSystem } from "./vectorSystem.js";

function convertToVSNode(node) {
  if (!node) return null;

  const isOperator = ["+", "-", "*", "/"].includes(node.value);

  return {
    type: isOperator ? "operator" : "operand",
    value: node.value,
    left: convertToVSNode(node.left),
    right: convertToVSNode(node.right),
  };
}

function main(expr) {
  console.log("Вхідний вираз:", expr);

  let tokens = lexAnalyzer(expr);

  const optimizer = new ExpressionOptimizer(tokens);
  optimizer.optimize();
  tokens = optimizer.tokens;

  const builder = new TreeBuilder(tokens);
  const ast = builder.parse();

  const parallelRoot = ParallelTreeBuilder.transform(ast);

  console.log("\n\nПаралельне дерево");
  printAsciiTree(parallelRoot);

  const system = new VectorSystem({
    addTime: 2, // час +/-
    mulTime: 4, // час * /
    addUnits: 1, // 1 блок
    mulUnits: 1,
  });

  const simTree = convertToVSNode(parallelRoot);
  const result = system.evaluate(simTree);

  console.log("T_seq =", result.T_seq);
  console.log("T_parallel =", result.T_parallel);
  console.log("Speedup =", result.speedup);
  console.log("Efficiency =", result.efficiency);
}

// Тест
main("(a + b) + (c + d)");

// a+b+c+d+e+f-d*f*g*c*s
// 0/b/c/v/d/e/g*t-v-b-d-s-e-g
// a*(b+(c+d)/e)+b*0+5+4-1*n
// 0+b*0+0*a+a*b+1
// 2+3+4+5+6+7+8*s-p
// (a+b+5)*2+0*(0/5-(6+3+d))
