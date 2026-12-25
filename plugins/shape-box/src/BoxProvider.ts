import { Group, Numbers } from '@svgframe/kernel';
import type { Shape, ShapeCatalog, ShapeProvider, ShapeRestoreContext, SvgElementSource } from '@svgframe/kernel';
import { Box } from './Box.js';

/**
 * 通过图形目录按名称创建 rect 和 text，无需导入另一个插件的实现类。
 * 先插入底色矩形，再插入标题，确保 SVG 按此顺序绘制时文字在上层。
 */
export class BoxProvider implements ShapeProvider {
  readonly type = 'box';
  readonly element = 'g';
  readonly kind = 'box';
  readonly content = 'shapes';
  readonly syntax = 'box <id> <x> <y> <w> <h> "<label>"';

  constructor(private readonly shapes: ShapeCatalog, private readonly fill: string) {}

  create(id: string, params: readonly string[]): Shape {
    if (params.length !== 5) throw new Error('invalid parameters for box');
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((key, index) => Numbers.parse(params[index]!, key)) as [number, number, number, number];
    const box = new Box(id);
    box.insert(this.shapes.create('rect', Box.frameId(id), [x, y, width, height].map(String).concat(this.fill)));
    box.insert(this.shapes.create('text', Box.labelId(id), [String(x + 20), String(y + height / 2 + 5), params[4]!]));
    return box;
  }

  /**
   * 读回时按派生 id 和类型检查两个直属部件。缺失或类型错误时给出警告，
   * 按普通组保留原属性和子节点，避免后续 set 访问不存在的部件。重复 id 已由内核提前检查。
   */
  restore(source: SvgElementSource, children: readonly Shape[], context: ShapeRestoreContext): Shape {
    const problem = this.problem(source.id, children);
    const shape = problem ? new Group(source.id) : new Box(source.id);
    if (problem) context.warn(`${problem}; read box ${source.id} as plain g`);
    for (const [attribute, value] of Object.entries(source.attributes)) {
      if (attribute !== 'id' && (problem || attribute !== 'data-kind')) shape.importAttribute(attribute, value);
    }
    for (const child of children) shape.container!.insert(child);
    return shape;
  }

  private problem(id: string, children: readonly Shape[]): string | undefined {
    for (const [partId, type] of [[Box.frameId(id), 'rect'], [Box.labelId(id), 'text']] as const) {
      const part = children.find(child => child.id === partId);
      if (!part) return `missing part ${partId}`;
      if (part.type !== type) return `part ${partId} is ${part.type}, expected ${type}`;
    }
    return undefined;
  }
}
