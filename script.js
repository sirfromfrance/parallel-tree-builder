import { lexAnalyzer } from "./analyzers/lexAnalyzer.js";
import {
  ParallelTreeBuilder,
  TreeBuilder,
  printAsciiTree,
  getParallelLevels,
} from "./parallelTreeBuilder/buildTree.js";
import { EquivalenceGenerator } from "./equivalentForm.js";

function main(expr) {
  console.log("Вхідний вираз:", expr);

  const tokens = lexAnalyzer(expr);

  const ast = new TreeBuilder(tokens).parse();

  const gen = new EquivalenceGenerator({ maxForms: 200 });
  const results = gen.generateAll(ast, {
    commutative: true,
    associative: true,
    distributive: true,
    expandBrackets: true,
  });
  results.forEach((item, i) => console.log(i + 1, item.expr));
}
// приклад
//main("a*b+a*c");
//main("a+b");
// main("(a + b) / c");
//main("(a + b) * (c + d)");
//main("(a + b*c) / ((d + e) * f)");
// main("a*b + a*c + a*d");
// main("(a + b)*(c + d + e)");

main("(a + b*c) * (d + e*f + g) + h*(i + j)");
