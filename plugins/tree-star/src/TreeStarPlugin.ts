import type { Plugin, PluginContext } from '@svgframe/kernel';
import { ModifiedStar } from './ModifiedStar.js';

/** 同一个实例既接收会话基准，也在 tree 渲染时读取这份基准。每次激活各自保存状态。 */
export class TreeStarPlugin implements Plugin {
  activate(context: PluginContext): void {
    const star = new ModifiedStar();
    context.registerTreeDecorator(star);
    context.observeSession(star);
  }
}
