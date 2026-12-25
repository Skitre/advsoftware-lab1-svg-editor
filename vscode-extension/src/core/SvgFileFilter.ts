/**
 * 文件作用：这是核心层的文件过滤模块，独立于 VS Code 运行。
 * 它封装了识别 SVG 普通文件的两条纯规则：先看文件名后缀，再结合文件类型做最终判定，
 * 既能让上层适配器先按路径快速筛选，也方便在纯 Node 环境下直接做单元测试。
 */
export class SvgFileFilter {
  // 检查路径是否以 .svg 结尾，其中 \. 匹配小数点，svg$ 锚定到末尾，i 标志表示忽略大小写
  isSvgName(path: string): boolean { return /\.svg$/i.test(path); }

  // 结合普通文件标志与后缀规则做最终判定，只有普通文件且以 .svg 结尾时返回 true
  isSvgFile(path: string, isRegularFile: boolean): boolean { return isRegularFile && this.isSvgName(path); }
}
