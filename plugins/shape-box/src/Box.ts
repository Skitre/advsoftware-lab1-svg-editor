import { Group } from '@svgframe/kernel';
import type { Shape } from '@svgframe/kernel';

/**
 * Box 在 SVG 中保存为 `<g data-kind="box">`，在编辑器中保留 box 类型。
 * 它可以整体移动或删除。dissolvable 阻止拆组，ownsPart 保护矩形和标题不被单独移出。
 */
export class Box extends Group {
  static frameId(id: string): string { return `${id}-rect`; }
  static labelId(id: string): string { return `${id}-label`; }

  override get type(): string { return 'box'; }
  override get dissolvable(): boolean { return false; }

  override ownsPart(child: Shape): boolean {
    return child.id === Box.frameId(this.id) || child.id === Box.labelId(this.id);
  }

  override describeComposition(): string {
    return `(g#${this.id} + rect#${Box.frameId(this.id)} + text#${Box.labelId(this.id)})`;
  }

  override attributes(): Readonly<Record<string, string>> {
    return { ...super.attributes(), 'data-kind': 'box' };
  }

  // 撤销和重做都会克隆文档。若沿用普通组的克隆实现，恢复后会丢失 box 的属性规则和部件保护。
  override clone(): Box {
    const copy = new Box(this.id);
    this.copyPresentationTo(copy);
    for (const child of this.children) copy.insert(child.clone());
    return copy;
  }
}
