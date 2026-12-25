import type { SessionObserver } from '../session/SessionObserver.js';
import type { AttributeHandler } from './AttributeHandler.js';
import type { Command } from './Command.js';
import type { ShapeCatalog } from './ShapeCatalog.js';
import type { ShapeProvider } from './ShapeProvider.js';
import type { TreeDecorator } from './TreeDecorator.js';

/**
 * 插件在 activate 期间通过四个 register 方法声明扩展，宿主校验后统一生效。
 * observeSession 用于订阅会话事件，无需在 contributes 中额外声明。
 */
export interface PluginContext {
  /** The `options` object from the plugin configuration (empty when none is given). */
  readonly options: Readonly<Record<string, unknown>>;
  /** 插件可以保留这份图形目录，在实际创建子图形时再查找提供者。 */
  readonly shapes: ShapeCatalog;
  registerShape(provider: ShapeProvider): void;
  registerCommand(command: Command): void;
  registerTreeDecorator(decorator: TreeDecorator): void;
  registerAttributeHandler(handler: AttributeHandler): void;
  observeSession(observer: SessionObserver): void;
}

/** A plugin module's default export: an instance of a class implementing this interface. */
export interface Plugin {
  activate(context: PluginContext): void | Promise<void>;
}
