import type { Shape } from '../domain/Shape.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
import type { AttributeHandler, AttributeService } from '../extension/AttributeHandler.js';
import { Registry } from './Registry.js';

/** set 在编辑草稿上执行。若没有处理器匹配，则由图形自身的属性规则处理。 */
export class AttributeRegistry extends Registry<AttributeHandler> implements AttributeService {
  constructor() { super('attributes'); }

  override nameOf(handler: AttributeHandler): string { return handler.name; }

  override validate(item: unknown): asserts item is AttributeHandler {
    super.validate(item);
    const handler = item as AttributeHandler;
    this.requireMethods(handler, ['handles', 'apply']);
    if (handler.priority !== undefined && !Number.isFinite(handler.priority)) this.violation(`${handler.name}: priority must be a finite number`);
  }

  set(document: SvgDocument, id: string, attribute: string, value: string): string {
    const shape = document.find(id);
    const fallback = `${shape.label} updated: ${attribute}=${JSON.stringify(value)}`;
    const handler = this.resolve(shape, attribute);
    if (!handler) { shape.set(attribute, value); return fallback; }
    // 处理器抛错就让本次编辑失败。下面的 fallback 只补充成功提示，不能再写一次属性。
    const message = handler.apply(shape, attribute, value, document);
    if (message !== undefined && typeof message !== 'string') this.violation(`${handler.name}: apply() must return a string or nothing`);
    return message || fallback;
  }

  /** 默认优先级为 0。最高分并列时报错，避免插件加载顺序决定同一条 set 的含义。 */
  resolve(shape: Shape, attribute: string): AttributeHandler | undefined {
    const matches = this.values().filter(handler => this.matches(handler, shape, attribute));
    if (matches.length <= 1) return matches[0];
    const top = Math.max(...matches.map(handler => handler.priority ?? 0));
    const winners = matches.filter(handler => (handler.priority ?? 0) === top);
    if (winners.length > 1) {
      throw new Error(`ambiguous attribute handlers for ${attribute} on ${shape.label}: ${winners.map(handler => handler.name).join(', ')}`);
    }
    return winners[0];
  }

  private matches(handler: AttributeHandler, shape: Shape, attribute: string): boolean {
    let result: unknown;
    try { result = handler.handles(shape, attribute); }
    catch (error) { throw new Error(`attribute handler ${handler.name} failed: ${error instanceof Error ? error.message : String(error)}`); }
    if (typeof result !== 'boolean') this.violation(`${handler.name}: handles() must return a boolean`);
    return result;
  }
}
