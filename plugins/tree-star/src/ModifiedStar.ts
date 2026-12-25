import type { SessionObserver, SvgDocument, TreeDecorator, TreeLine } from '@svgframe/kernel';
import { ContentFingerprint } from './ContentFingerprint.js';

/**
 * 在 init、read 或 save 成功时记下基准，渲染 tree 时再比较当前内容。
 * 新节点没有对应的基准，所以会带星号。撤销到基准内容后，星号会自动消失，
 * 无需记录每次编辑改了哪些节点，也无需为 undo 和 redo 单独维护标记。
 */
export class ModifiedStar implements TreeDecorator, SessionObserver {
  readonly name = 'modified-star';
  private savedShapes: ReadonlyMap<string, string> = new Map();
  private savedDocument?: string;

  baseline(document: SvgDocument): void {
    this.savedShapes = ContentFingerprint.ofShapes(document);
    this.savedDocument = ContentFingerprint.ofDocument(document);
  }

  label(line: TreeLine): string | undefined {
    const dirty = line.shape
      ? this.savedShapes.get(line.shape.id) !== ContentFingerprint.ofShape(line.shape)
      : this.savedDocument !== ContentFingerprint.ofDocument(line.document);
    return dirty ? '*' : undefined;
  }
}
