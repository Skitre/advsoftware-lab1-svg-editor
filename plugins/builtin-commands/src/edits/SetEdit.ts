import { EditCommand } from '@svgframe/kernel';
import type { AttributeService, SvgDocument } from '@svgframe/kernel';
/** 一次 set 对应一次撤销，即使处理器把修改转发给复合图形的子节点。 */
export class SetEdit extends EditCommand {
  constructor(private readonly attributes: AttributeService, private readonly id: string,
    private readonly attribute: string, private readonly value: string) { super(); }
  protected override apply(document: SvgDocument): string {
    return this.attributes.set(document, this.id, this.attribute, this.value);
  }
}
