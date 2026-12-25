import type { Plugin, PluginContext } from '@svgframe/kernel';
import { BoxAttributeHandler } from './BoxAttributeHandler.js';
import { BoxProvider } from './BoxProvider.js';
import { BoxTypeLabel } from './BoxTypeLabel.js';

/** 一次激活同时扩展 create/read、set 和 tree。配置项 fill 只决定新建方框的默认底色。 */
export class BoxPlugin implements Plugin {
  static readonly defaultFill = '#4a90d9';

  activate(context: PluginContext): void {
    const fill = context.options.fill ?? BoxPlugin.defaultFill;
    if (typeof fill !== 'string' || !fill) throw new Error('option fill must be a non-empty string');
    context.registerShape(new BoxProvider(context.shapes, fill));
    context.registerAttributeHandler(new BoxAttributeHandler());
    context.registerTreeDecorator(new BoxTypeLabel());
  }
}
