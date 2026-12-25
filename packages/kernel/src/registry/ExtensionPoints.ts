import { AttributeRegistry } from './AttributeRegistry.js';
import { CommandRegistry } from './CommandRegistry.js';
import { DecoratorRegistry } from './DecoratorRegistry.js';
import type { Registry } from './Registry.js';
import { ShapeRegistry } from './ShapeRegistry.js';
import type { ExtensionCategory } from '../extension/ExtensionCategory.js';

/** 安装器按类别统一登记，运行时分别按图形类型、命令名、装饰器顺序和属性匹配规则调用。 */
export class ExtensionPoints {
  readonly shapes = new ShapeRegistry();
  readonly commands = new CommandRegistry();
  readonly decorators = new DecoratorRegistry();
  readonly attributes = new AttributeRegistry();

  registry(category: ExtensionCategory): Registry<unknown> {
    const registries: Readonly<Record<ExtensionCategory, Registry<unknown>>> = {
      shapes: this.shapes, commands: this.commands, decorators: this.decorators, attributes: this.attributes,
    };
    return registries[category];
  }
}
