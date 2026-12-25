import type { Shape, SvgDocument } from '@svgframe/kernel';

/**
 * 节点指纹记录自身内容和直属子节点的有序 id 列表。改子节点颜色不会改变父节点指纹，
 * 增删或重排直属子节点则会。根行另用整份文档的指纹，能反映任意深度的改动。
 */
export class ContentFingerprint {
  static ofShape(shape: Shape): string {
    return JSON.stringify([shape.type, shape.tag, shape.attributes(), shape.textContent ?? null, shape.children.map(child => child.id)]);
  }

  /** Per-id fingerprints of every shape in the document. */
  static ofShapes(document: SvgDocument): ReadonlyMap<string, string> {
    return new Map(document.all().map(shape => [shape.id, ContentFingerprint.ofShape(shape)]));
  }

  /** The whole document: canvas size, viewBox, root presentation and every shape in document order. */
  static ofDocument(document: SvgDocument): string {
    return JSON.stringify([document.width, document.height, document.viewBox, document.canvasPresentation(),
      document.children.map(child => child.id), [...ContentFingerprint.ofShapes(document)]]);
  }
}
