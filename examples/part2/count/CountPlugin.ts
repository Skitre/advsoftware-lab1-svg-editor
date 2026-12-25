import type { Plugin, PluginContext } from '@svgframe/kernel';
import { CountCommand } from './CountCommand.js';

class CountPlugin implements Plugin {
  activate(context: PluginContext): void {
    // 命令名要与本目录 package.json 中的 contributes.commands 一致。
    context.registerCommand(new CountCommand());
  }
}

export default new CountPlugin();
