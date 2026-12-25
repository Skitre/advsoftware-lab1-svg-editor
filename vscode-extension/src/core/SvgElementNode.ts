/**
 * 文件作用：这是核心层的数据结构定义文件，描述大纲解析器产出的单个 SVG 元素节点。
 * 每个节点保存元素的标签名、可选编号、子元素列表，以及四个 UTF-16 字符偏移下标，
 * 供上层适配器换算成 VS Code 的行号列号范围与大纲树。
 */
export interface SvgElementNode {
  // XML 元素标签名，例如 svg、g、rect 或 text
  readonly tag: string;
  // 元素的 id 属性值；源码中存在 id 属性时保存其文本，否则为 undefined
  readonly id?: string;
  // 元素起始偏移，即开始标签左尖括号在整段文本中的字符下标
  readonly start: number;
  // 元素结束偏移，即闭合标签右尖括号之后的字符下标，采用左闭右开区间覆盖整个元素
  readonly end: number;
  // 标签名起始偏移，指向开始标签里标签名的首字符，用于点击大纲时的精确光标定位
  readonly nameStart: number;
  // 标签名结束偏移，指向标签名末尾的后一位，与 nameStart 一起精确框出标签名文本
  readonly nameEnd: number;
  // 直接子元素数组，按源码顺序递归组成嵌套树结构
  readonly children: readonly SvgElementNode[];
}
