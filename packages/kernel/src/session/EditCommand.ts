import type { SvgDocument } from '../domain/SvgDocument.js';

/** 命令模式结合备忘录模式。每条编辑保存前后两份快照，重做只恢复结果，无需重新调用插件。 */
export abstract class EditCommand {
  private before?: SvgDocument;
  private after?: SvgDocument;
  private message = '';

  execute(document: SvgDocument): { document: SvgDocument; message: string } {
    const draft = document.clone();
    // 插件只修改草稿。即使改了一部分后抛错，当前文档和历史记录也不会被替换。
    const message = this.apply(draft);
    this.before = document.clone();
    this.after = draft.clone();
    this.message = message;
    return { document: draft, message };
  }

  undo(): { document: SvgDocument; message: string } {
    if (!this.before) throw new Error('command has not executed');
    return { document: this.before.clone(), message: `undone: ${this.message}` };
  }

  redo(): { document: SvgDocument; message: string } {
    if (!this.after) throw new Error('command has not executed');
    return { document: this.after.clone(), message: `redone: ${this.message}` };
  }

  protected abstract apply(document: SvgDocument): string;
}
