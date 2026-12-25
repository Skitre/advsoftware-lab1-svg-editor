import type { Command, CommandArguments, CommandContext } from '@svgframe/kernel';
import { ShapeStatistics } from './ShapeStatistics.js';

/** stats 只读文档快照，不进入撤销栈。紧接着执行 undo 仍会撤销上一次编辑。 */
export class StatsCommand implements Command {
  readonly name = 'stats';
  readonly syntax = 'stats';
  readonly requiresDocument = true;

  execute(args: CommandArguments, context: CommandContext): readonly string[] {
    args.count(0);
    return [ShapeStatistics.of(context.session.snapshot()).format()];
  }
}
