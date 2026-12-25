import type { Shape, SvgDocument } from '@svgframe/kernel';

/**
 * 从画布的直接子节点开始深度优先遍历，按首次出现的顺序统计各类叶子，根节点不计入。
 * 用 container 能力区分容器和叶子，因此空组也算容器，新增复合图形无需修改统计逻辑。
 */
export class ShapeStatistics {
  private readonly leaves = new Map<string, number>();
  private leafTotal = 0;
  private containers = 0;

  static of(document: SvgDocument): ShapeStatistics {
    const statistics = new ShapeStatistics();
    statistics.visit(document.children);
    return statistics;
  }

  /** e.g. `rect: 3  circle: 1  text: 2  (total 6, containers 2)`. */
  format(): string {
    return [...Array.from(this.leaves, ([type, count]) => `${type}: ${count}`),
      `(total ${this.leafTotal}, containers ${this.containers})`].join('  ');
  }

  private visit(shapes: readonly Shape[]): void {
    for (const shape of shapes) {
      if (shape.container) {
        this.containers++;
        this.visit(shape.children);
      } else {
        this.leaves.set(shape.type, (this.leaves.get(shape.type) ?? 0) + 1);
        this.leafTotal++;
      }
    }
  }
}
