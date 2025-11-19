import { lexAnalyzer } from "./analyzers/lexAnalyzer.js";
import { syntaxAnalyzer } from "./analyzers/syntaxAnalyzer.js";
import { ExpressionOptimizer } from "./optimizeTree.js";
import { ParallelTreeBuilder, TreeBuilder } from "./buildTree.js";
import { TreeNode } from "./TreeNode.js";

function main(expr) {
  console.log("Вхідний вираз:", expr);

  let tokens = lexAnalyzer(expr);
  console.log("Токени:", tokens);

  const optimizer = new ExpressionOptimizer(tokens);
  optimizer.optimize();
  tokens = optimizer.tokens;

  console.log("Оптимізовані токени:", tokens);
  console.log("Зміни:", optimizer.optimizations);

  const builder = new TreeBuilder(tokens);
  const root = builder.parse();

  const parallelRoot = ParallelTreeBuilder.transform(root);

  console.log("\n\nПаралельне дерево ");
  printAsciiTree(parallelRoot);

  const levels = getParallelLevels(parallelRoot);
  console.log("\n\n Рівні паралелізму ");
  console.log(levels);
}

main("64-(32-16)-8-(4-2-1)");
