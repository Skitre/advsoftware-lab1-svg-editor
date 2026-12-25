import type {
  AttributeHandler, Command, ExtensionCategory, ExtensionPoints, PluginContext, SessionObserver,
  ShapeCatalog, ShapeProvider, TreeDecorator, EditorSession, Registry,
} from '@svgframe/kernel/host';
import { Contributions } from './Contributions.js';

type Staged = { readonly category: ExtensionCategory; readonly item: unknown };

/**
 * 每次 activate 都使用独立的暂存区。stage 立即检查接口，把通过检查的对象留到 commit。
 * 会话观察者也要等到提交时才订阅，避免安装失败的插件继续收到通知。
 */
export class StagingContext implements PluginContext {
  private readonly staged: Staged[] = [];
  private readonly observers: SessionObserver[] = [];
  private closed = false;

  constructor(private readonly extensions: ExtensionPoints, readonly options: Readonly<Record<string, unknown>>,
    readonly shapes: ShapeCatalog) {}

  registerShape(provider: ShapeProvider): void { this.stage('shapes', provider); }
  registerCommand(command: Command): void { this.stage('commands', command); }
  registerTreeDecorator(decorator: TreeDecorator): void { this.stage('decorators', decorator); }
  registerAttributeHandler(handler: AttributeHandler): void { this.stage('attributes', handler); }

  observeSession(observer: SessionObserver): void {
    this.assertOpen();
    if (typeof observer !== 'object' || observer === null) throw new Error('session observer must be an object');
    this.observers.push(observer);
  }

  /** occupied 查已安装的插件，seen 查本次激活内的重复项。不同扩展类别允许使用同名键。 */
  duplicates(): readonly string[] {
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const { category, item } of this.staged) {
      const registry = this.extensions.registry(category);
      for (const key of registry.keysOf(item)) {
        const qualified = `${category}/${key}`;
        if (registry.occupied(key) || seen.has(qualified)) duplicates.push(qualified);
        seen.add(qualified);
      }
    }
    return duplicates;
  }

  registered(): Contributions {
    return Contributions.of(this.staged.map(({ category, item }) => [category, this.extensions.registry(category).nameOf(item)] as const));
  }

  commit(session: EditorSession): void {
    this.close();
    for (const { category, item } of this.staged) this.extensions.registry(category).register(item);
    for (const observer of this.observers) session.observe(observer);
  }

  /** 成功或失败都会关闭上下文，防止插件保留引用后绕过本次校验继续注册。 */
  close(): void { this.closed = true; }

  private stage(category: ExtensionCategory, item: unknown): void {
    this.assertOpen();
    const registry: Registry<unknown> = this.extensions.registry(category);
    registry.validate(item);
    this.staged.push({ category, item });
  }

  private assertOpen(): void {
    if (this.closed) throw new Error('plugin context is closed; register extensions during activate()');
  }
}
