import type { EditorSession } from '../session/EditorSession.js';
import type { AttributeService } from './AttributeHandler.js';
import type { CommandArguments } from './CommandArguments.js';
import type { ShapeCatalog } from './ShapeCatalog.js';
import type { TreeView } from './TreeDecorator.js';

/** Read-only view of the registered commands for `help`. */
export interface CommandCatalog {
  syntaxes(): readonly string[];
}

/** Kernel services available to a command while it executes. */
export interface CommandContext {
  readonly session: EditorSession;
  readonly shapes: ShapeCatalog;
  readonly attributes: AttributeService;
  readonly commands: CommandCatalog;
  readonly tree: TreeView;
}

/**
 * 每条命令由 CommandDispatcher 调用。查询可以直接读取快照，可撤销的编辑要交给
 * session.edit，让会话统一管理历史。命令失败时抛出异常，保持会话状态不变。
 */
export interface Command {
  /** Registration name and the first word of the input line. */
  readonly name: string;
  /** Help line, also used in `usage:` errors. */
  readonly syntax: string;
  /** When true the dispatcher rejects the command before `init`/`read`. */
  readonly requiresDocument: boolean;
  /** Returns the output lines. */
  execute(args: CommandArguments, context: CommandContext): readonly string[];
}
