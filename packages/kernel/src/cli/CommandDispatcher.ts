import { CommandArguments } from '../extension/CommandArguments.js';
import type { CommandContext } from '../extension/Command.js';
import type { Token } from '../extension/Token.js';
import type { CommandRegistry } from '../registry/CommandRegistry.js';

/** 首个词用于查找命令，余下的词交给命令按自己的语法解析。新增命令只需注册。 */
export class CommandDispatcher {
  constructor(private readonly commands: CommandRegistry, private readonly context: CommandContext) {}

  execute(tokens: readonly Token[]): readonly string[] {
    if (!tokens.length) return [];
    const command = this.commands.lookup(tokens[0]!.value);
    // 需要文档的命令在执行前统一检查会话，init、read 等命令可在空会话中执行。
    if (command.requiresDocument) this.context.session.snapshot();
    const lines: unknown = command.execute(new CommandArguments(tokens.slice(1), command.syntax), this.context);
    if (!Array.isArray(lines) || lines.some(line => typeof line !== 'string')) {
      throw new Error(`commands contract violation: ${command.name}: execute() must return string lines`);
    }
    return lines;
  }
}
