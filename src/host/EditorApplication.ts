import type { Readable, Writable } from 'node:stream';
import {
  CommandDispatcher, EditorSession, ExtensionPoints, FileDocumentStore, Lexer, Repl, SvgCodec, TreeRenderer,
} from '@svgframe/kernel/host';
import type { DocumentStore } from '@svgframe/kernel/host';
import type { Diagnostics } from './Diagnostics.js';
import { PluginInstaller } from './PluginInstaller.js';
import { PluginLoader } from './PluginLoader.js';

/** 每个应用有自己的一组注册表和一个编辑会话，应用之间的插件和撤销历史互不影响。 */
export class EditorApplication {
  readonly extensions = new ExtensionPoints();
  readonly session: EditorSession;
  readonly installer: PluginInstaller;
  readonly loader: PluginLoader;
  private readonly dispatcher: CommandDispatcher;
  private readonly lexer = new Lexer();

  constructor(diagnostics: Diagnostics, store?: DocumentStore) {
    // 读 SVG 和执行 create 共享同一个图形注册表，稍后安装的提供者在两条路径上都可用。
    this.session = new EditorSession(store ?? new FileDocumentStore(new SvgCodec(this.extensions.shapes)));
    this.dispatcher = new CommandDispatcher(this.extensions.commands, {
      session: this.session, shapes: this.extensions.shapes, attributes: this.extensions.attributes,
      commands: this.extensions.commands, tree: new TreeRenderer(this.extensions.decorators),
    });
    this.installer = new PluginInstaller(this.extensions, this.session, diagnostics);
    this.loader = new PluginLoader(this.installer, diagnostics);
  }

  execute(line: string): readonly string[] { return this.dispatcher.execute(this.lexer.tokenize(line)); }

  run(input: Readable, output: Writable, errors: Writable, interactive: boolean): Promise<boolean> {
    return new Repl(this.dispatcher, this.lexer).run(input, output, errors, interactive);
  }
}
