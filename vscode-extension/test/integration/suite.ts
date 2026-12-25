/**
 * 文件作用：这是运行在真实 VS Code 扩展宿主进程内的端到端集成测试套件。
 * 它通过 VS Code 原生命令和真实工作区文件，完整验证扩展激活、大纲展示、光标定位、
 * 编辑实时更新、残缺清空与撤销恢复、大小写后缀兼容以及文件角标提供者。
 */
import assert from 'node:assert/strict';
import * as vscode from 'vscode';
import { SvgFileDecorationProvider } from '../../src/vscode/SvgFileDecorationProvider';

// 定义大纲符号的精简结构类型，供递归拍平与行号断言使用
type Named = { name: string; children: Named[]; selectionRange: vscode.Range };

// 将 DocumentSymbol 树拍平成带缩进的名称数组，方便逐行核对
const tree = (symbols: Named[], depth = 0): string[] =>
  symbols.flatMap(symbol => [`${'  '.repeat(depth)}${symbol.name}`, ...tree(symbol.children, depth + 1)]);

// 调用 VS Code 原生大纲查询命令，真实走通宿主路由与插件回调全链路
async function symbolsOf(uri: vscode.Uri): Promise<Named[]> {
  return (await vscode.commands.executeCommand<Named[]>('vscode.executeDocumentSymbolProvider', uri)) ?? [];
}

export async function run(): Promise<void> {
  // 获取当前打开的 examples 测试工作区路径
  const folder = vscode.workspace.workspaceFolders![0]!.uri;
  const file = (name: string) => vscode.Uri.joinPath(folder, name);
  // 按 publisher.name 查找并显式激活本扩展
  const extension = vscode.extensions.getExtension('advsoftware-lab.svg-badge-outline');
  if (!extension) throw new Error('extension is not installed in the development host');
  await extension.activate();
  const evidence: string[] = [];

  // 第一步：打开 example.svg，核对完整大纲树以及 rect#start 定位到从 0 计数的第 2 行即编辑器第 3 行
  const document = await vscode.workspace.openTextDocument(file('example.svg'));
  await vscode.window.showTextDocument(document);
  const symbols = await symbolsOf(document.uri);
  assert.deepEqual(tree(symbols), ['svg', '  rect#start', '  text', '  g#flowchart', '    g#n1', '      rect#n1-rect',
    '      text#n1-label', '    line#arrow1', '    defs', '      path']);
  assert.equal(symbols[0]!.children[0]!.selectionRange.start.line, 2, 'rect#start selects line 3');
  evidence.push('outline example.svg:', ...tree(symbols).map(line => `  ${line}`));

  // 第二步：通过 WorkspaceEdit 插入新的 circle 元素，确认大纲随之实时更新
  const edit = new vscode.WorkspaceEdit();
  edit.insert(document.uri, document.positionAt(document.getText().indexOf('  <g id="flowchart">')), '  <circle id="added" r="2"/>\n');
  assert.ok(await vscode.workspace.applyEdit(edit));
  assert.ok(tree(await symbolsOf(document.uri)).includes('  circle#added'), 'outline follows edits');
  evidence.push('after inserting <circle id="added">: circle#added listed');

  // 第三步：删除末尾闭合标签制造不完整 XML，验证大纲清空，随后连续两次 undo 恢复全部 10 个节点
  const breakIt = new vscode.WorkspaceEdit();
  breakIt.delete(document.uri, new vscode.Range(document.positionAt(document.getText().lastIndexOf('</svg>')), document.positionAt(document.getText().length)));
  assert.ok(await vscode.workspace.applyEdit(breakIt));
  assert.deepEqual(await symbolsOf(document.uri), [], 'incomplete XML clears the outline');
  evidence.push('after deleting </svg>: outline empty, extension still active');
  await vscode.commands.executeCommand('undo'); await vscode.commands.executeCommand('undo');
  assert.equal(tree(await symbolsOf(document.uri)).length, 10, 'restored after undo');

  // 第四步：打开残缺文件 broken.svg，确认其大纲为空
  const broken = await vscode.workspace.openTextDocument(file('broken.svg'));
  assert.deepEqual(await symbolsOf(broken.uri), []);
  evidence.push('broken.svg: outline empty');

  // 第五步：验证大写与混合大小写文件 upper.SVG、mixed.SvG 同时具备 [] 徽章和完整大纲
  const decorations = new SvgFileDecorationProvider();
  for (const name of ['upper.SVG', 'mixed.SvG']) {
    const doc = await vscode.workspace.openTextDocument(file(name));
    assert.equal((await decorations.provideFileDecoration(doc.uri))?.badge, '[]', name);
    assert.deepEqual(tree(await symbolsOf(doc.uri)), ['svg', '  circle#dot'], name);
    evidence.push(`${name}: badge and outline present`);
  }
  // 第六步：对工作区里的普通 SVG、文本文件和同名目录调用真实文件装饰校验
  for (const [name, expected] of [['example.svg', '[]'], ['broken.svg', '[]'], ['notes.txt', undefined], ['folder.svg', undefined]] as const) {
    const decoration = await decorations.provideFileDecoration(file(name));
    assert.equal(decoration?.badge, expected, name);
    evidence.push(`decoration ${name}: ${decoration?.badge ?? '(none)'}`);
  }
  // 确认扩展在全部用例执行完成后仍处于激活状态
  assert.ok(extension.isActive, 'extension survived malformed input');
  // 输出带 VS Code 版本号的集成验证日志
  console.log(`VSCode ${vscode.version} integration evidence:\n${evidence.join('\n')}`);
}
