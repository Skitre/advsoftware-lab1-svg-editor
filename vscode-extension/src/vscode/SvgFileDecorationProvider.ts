/**
 * 文件作用：这是 VS Code 适配层的文件标记提供者，采用适配器模式连接宿主与核心过滤模块。
 * 它接收资源管理器传入的文件地址，调用虚拟文件系统判断普通文件类型，
 * 经由 SvgFileFilter 确认后向宿主返回包含 [] 角标和悬停提示的纯数据装饰对象。
 */
import * as vscode from 'vscode';
import { SvgFileFilter } from '../core/SvgFileFilter';

export class SvgFileDecorationProvider implements vscode.FileDecorationProvider {
  // 显示在资源管理器文件名右侧的角标文字
  static readonly badge = '[]';

  // 注入核心文件过滤器，默认创建 SvgFileFilter 实例
  constructor(private readonly filter = new SvgFileFilter()) {}

  // 宿主渲染资源管理器条目时回调此方法，按后缀和文件类型返回装饰结果
  async provideFileDecoration(uri: vscode.Uri): Promise<vscode.FileDecoration | undefined> {
    // 第一步先按路径后缀做快速筛选，非 .svg 路径直接返回 undefined
    if (!this.filter.isSvgName(uri.path)) return undefined;
    let isFile = false;
    try {
      // 第二步调用 VS Code 虚拟文件系统查询条目类型，通过按位与判断其是否带有普通文件标志 FileType.File
      isFile = ((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.File) !== 0;
    } catch {
      return undefined;
    }
    // 第三步交由核心过滤器做最终裁决，区分普通 SVG 文件与同名文件夹
    if (!this.filter.isSvgFile(uri.path, isFile)) return undefined;
    // 返回纯数据装饰对象，由宿主在文件名右侧绘制 [] 角标与悬停提示 SVG file
    return new vscode.FileDecoration(SvgFileDecorationProvider.badge, 'SVG file');
  }
}
