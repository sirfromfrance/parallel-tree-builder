export class TreeNode {
  constructor(value, type = "operand") {
    this.value = value;
    this.type = type;
    this.left = null;
    this.right = null;
    this.level = 0;
  }
}
