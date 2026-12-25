/**
 * 文件作用：这是 VS Code 适配层的大纲符号提供者，采用适配器模式连接宿主与核心扫描器。
 * 它读取当前文档全文交给 SvgOutlineParser，再把返回的 UTF-16 字符偏移节点树
 * 转换为包含行号列号范围、图标类型和标签编号的 DocumentSymbol 树交回宿主渲染。
 */
import * as vscode from 'vscode';
import type { SvgElementNode } from '../core/SvgElementNode';
import { SvgOutlineParser } from '../core/SvgOutlineParser';

export class SvgDocumentSymbolProvider implements vscode.DocumentSymbolProvider {
  // 注入核心大纲扫描器，默认创建 SvgOutlineParser 实例
  constructor(private readonly parser = new SvgOutlineParser()) {}

  // 用户打开或编辑 SVG 文本文档时，由 VS Code 自动回调此方法获取大纲符号列表
  provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
    // 取出文档全文交给扫描器，解析结果为 undefined 时映射为空数组
    const roots = this.parser.parse(document.getText()) ?? [];
    // 将顶层节点递归转换为 VS Code 的 DocumentSymbol 对象
    return roots.map(node => this.symbol(document, node, true));
  }

  // 将单个 SvgElementNode 及其子节点递归转换为 DocumentSymbol
  private symbol(document: vscode.TextDocument, node: SvgElementNode, root: boolean): vscode.DocumentSymbol {
    // 按层级语义映射大纲图标：根节点使用 File，含子节点的容器使用 Namespace，叶子节点使用 Object
    const kind = root ? vscode.SymbolKind.File : node.children.length ? vscode.SymbolKind.Namespace : vscode.SymbolKind.Object;
    // 调用 document.positionAt 将字符偏移换算为行列坐标，range 覆盖整个元素
    const range = new vscode.Range(document.positionAt(node.start), document.positionAt(node.end));
    // selection 精确覆盖起始标签名，用于点击大纲节点时的光标定位
    const selection = new vscode.Range(document.positionAt(node.nameStart), document.positionAt(node.nameEnd));
    // 构造大纲符号：有 id 时显示为 tag#id，无 id 时只显示 tag，副标题留空串
    const symbol = new vscode.DocumentSymbol(node.id === undefined ? node.tag : `${node.tag}#${node.id}`, '', kind, range, selection);
    // 递归挂载全部子符号，形成完整嵌套大纲树
    symbol.children = node.children.map(child => this.symbol(document, child, false));
    return symbol;
  }
}
