import type { Command, CommandArguments, CommandContext } from '@svgframe/kernel';

/** 统计画布根节点以下的所有元素，包括组和复合图形的内部部件。 */
export class CountCommand implements Command {
  readonly name = 'count';
  readonly syntax = 'count';
  readonly requiresDocument = true;

  execute(args: CommandArguments, context: CommandContext): readonly string[] {
    args.count(0);
    // 只读快照，所以下一次 undo 仍然撤销上一条编辑。
    return [String(context.session.snapshot().count)];
  }
}
