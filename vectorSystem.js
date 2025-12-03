export class ExecutionUnit {
  constructor({ count = 1, latency = 2, II = 1 } = {}) {
    this.count = count;
    this.latency = latency;
    this.II = II;
    this.freeAt = new Array(count).fill(0);
  }

  schedule(earliestStart) {
    let bestIdx = 0;
    let bestFree = this.freeAt[0];

    for (let i = 1; i < this.count; i++) {
      if (this.freeAt[i] < bestFree) {
        bestFree = this.freeAt[i];
        bestIdx = i;
      }
    }

    const start = Math.max(earliestStart, this.freeAt[bestIdx]);

    const finish = start + this.latency;

    this.freeAt[bestIdx] = start + this.II;

    return { start, finish, unitIndex: bestIdx };
  }

  reset() {
    this.freeAt.fill(0);
  }
}

export class VectorSystem {
  constructor(config = {}) {
    this.addTime = config.addTime ?? 2;
    this.mulTime = config.mulTime ?? 4;

    this.addII = config.addII ?? 1;
    this.mulII = config.mulII ?? 1;

    this.addUnits = new ExecutionUnit({
      count: config.addUnits ?? 1,
      latency: this.addTime,
      II: this.addII,
    });

    this.mulUnits = new ExecutionUnit({
      count: config.mulUnits ?? 1,
      latency: this.mulTime,
      II: this.mulII,
    });

    this.scheduled = new Map();
  }

  reset() {
    this.addUnits.reset();
    this.mulUnits.reset();
    this.scheduled.clear();
  }

  run(root) {
    this.reset();
    const finish = this._simulateNode(root);
    return {
      T_parallel: finish,
      schedule: this.getSchedule(),
    };
  }

  _simulateNode(node) {
    if (!node) return 0;
    if (node.type === "operand") {
      this.scheduled.set(node, { start: 0, finish: 0, op: null });
      return 0;
    }

    const leftFinish = this._simulateNode(node.left);
    const rightFinish = this._simulateNode(node.right);
    const dataReady = Math.max(leftFinish, rightFinish);

    const op = node.value;
    const unit = op === "+" || op === "-" ? this.addUnits : this.mulUnits;

    const { start, finish, unitIndex } = unit.schedule(dataReady);

    this.scheduled.set(node, { start, finish, op, unitIndex });
    return finish;
  }

  computeSequentialTime(root) {
    if (!root) return 0;
    if (root.type === "operand") return 0;

    const left = this.computeSequentialTime(root.left);
    const right = this.computeSequentialTime(root.right);

    const op = root.value;
    const latency = op === "+" || op === "-" ? this.addTime : this.mulTime;

    return left + right + latency;
  }

  evaluate(root) {
    const { T_parallel } = this.run(root);
    const T_seq = this.computeSequentialTime(root);

    const processors = 2; // 1 add + 1 mul

    const speedup = T_seq / T_parallel;
    const efficiency = speedup / processors;

    return {
      T_seq,
      T_parallel,
      speedup,
      efficiency,
      schedule: this.getSchedule(),
    };
  }

  getSchedule() {
    const arr = [];
    for (const [node, info] of this.scheduled.entries()) {
      if (node.type === "operand") continue;
      arr.push({ ...info, label: node.value });
    }
    arr.sort((a, b) => a.start - b.start);
    return arr;
  }
}
