import type { AttributeHandler, Shape, SvgDocument } from '@svgframe/kernel';
import { Box } from './Box.js';

/**
 * 例如 set n1 fill red 写入 n1-rect 的 fill，set n1 label "完成" 则修改 n1-label 的文字。
 * handles 只判断能否接管，真正的修改留到 apply。stroke 等属性仍由组自身处理。
 */
export class BoxAttributeHandler implements AttributeHandler {
  readonly name = 'box-attributes';

  handles(shape: Shape, attribute: string): boolean {
    return shape.type === 'box' && (attribute === 'fill' || attribute === 'label');
  }

  apply(shape: Shape, attribute: string, value: string, document: SvgDocument): string {
    if (attribute === 'fill') {
      document.find(Box.frameId(shape.id)).set('fill', value);
      return `${shape.label} fill propagated to ${Box.frameId(shape.id)}`;
    }
    document.find(Box.labelId(shape.id)).set('text', value);
    return `${shape.label} label updated: ${JSON.stringify(value)}`;
  }
}
