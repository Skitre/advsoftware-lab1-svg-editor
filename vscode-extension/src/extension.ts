/**
 * 文件作用：这是 VS Code 扩展的唯一入口文件。
 * 它在扩展被 VS Code 激活时执行，负责把文件标记提供者和大纲符号提供者注册给宿主，
 * 让宿主按照控制反转的方式在合适时机回调插件，并统一管理这两项能力的生命周期。
 */
import * as vscode from 'vscode';
import { SvgDocumentSymbolProvider } from './vscode/SvgDocumentSymbolProvider';
import { SvgFileDecorationProvider } from './vscode/SvgFileDecorationProvider';

// VS Code 在启动完成事件 onStartupFinished 触发后自动调用此入口函数
export function activate(context: vscode.ExtensionContext): void {
  // 把两个注册凭证加入 context.subscriptions，停用或卸载扩展时由 VS Code 统一释放
  context.subscriptions.push(
    // 注册资源管理器文件装饰提供者，宿主渲染左侧文件列表时会回调它来决定是否显示 [] 标记
    vscode.window.registerFileDecorationProvider(new SvgFileDecorationProvider()),
    // 注册文档大纲提供者；选择器写入 **/*.[sS][vV][gG] 以兼容任意大小写后缀，同时匹配 VS Code 默认把 .svg 识别为 xml 的情况
    vscode.languages.registerDocumentSymbolProvider(
      [{ pattern: '**/*.[sS][vV][gG]' }, { language: 'svg' }],
      new SvgDocumentSymbolProvider(),
    ),
  );
}

// 扩展停用钩子，资源已交由 context.subscriptions 托管
export function deactivate(): void {}
