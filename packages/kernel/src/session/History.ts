import type { SvgDocument } from '../domain/SvgDocument.js';
import type { EditCommand } from './EditCommand.js';

export class History {
  private undoStack: EditCommand[] = [];
  private redoStack: EditCommand[] = [];
  private blocked = true;

  execute(command: EditCommand, document: SvgDocument): { document: SvgDocument; message: string } {
    // 先执行，再入栈。撤销后若新编辑失败，之前可重做的命令仍然有效。
    const result = command.execute(document);
    this.undoStack.push(command);
    this.redoStack = [];
    this.blocked = false;
    return result;
  }

  undo(): { document: SvgDocument; message: string } {
    this.assertAllowed();
    const command = this.undoStack.at(-1);
    if (!command) throw new Error('nothing to undo');
    const result = command.undo();
    this.undoStack.pop(); this.redoStack.push(command);
    return result;
  }

  redo(): { document: SvgDocument; message: string } {
    this.assertAllowed();
    const command = this.redoStack.at(-1);
    if (!command) throw new Error('nothing to redo');
    const result = command.redo();
    this.redoStack.pop(); this.undoStack.push(command);
    return result;
  }

  /** 新建、读取、保存和调整画布大小都会清空两栈，阻止撤销跨过这些操作。 */
  barrier(): void {
    this.undoStack = []; this.redoStack = []; this.blocked = true;
  }

  private assertAllowed(): void {
    if (this.blocked) throw new Error('undo not allowed after io command');
  }
}
