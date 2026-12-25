/**
 * 文件作用：这是核心层的 XML 大纲扫描器模块，独立于 VS Code 运行。
 * 它把整段 SVG 文本扫描成带 UTF-16 字符偏移的 SvgElementNode 嵌套树，
 * 支持跳过注释与声明、提取并解码元素 id、校验单根与唯一属性等结构规则，
 * 当文本结构完整时返回元素树，遇到不完整或畸形结构时返回 undefined。
 */
import type { SvgElementNode } from './SvgElementNode';

// 扫描过程中已经读到开始标签、正在等待闭合标签的临时节点结构
type OpenElement = { tag: string; id?: string; start: number; nameStart: number; nameEnd: number; children: SvgElementNode[] };

export class SvgOutlineParser {
  // 匹配合法 XML 名称的粘性正则：首字符为 Unicode 字母、下划线或冒号，后续可含数字、点与连字符，u 开启 Unicode 模式，y 要求从 lastIndex 原地匹配
  private static readonly namePattern = /[\p{L}_:][\p{L}\p{N}_:.\-]*/uy;
  // 匹配连续空白字符的粘性正则，用于原地跳过空格、制表符和换行
  private static readonly space = /\s*/y;

  // 对外解析入口，调用内部 scan 执行扫描，遇到语法错误时统一返回 undefined
  parse(text: string): readonly SvgElementNode[] | undefined {
    try { return this.scan(text); } catch { return undefined; }
  }

  // 主扫描流程，通过显式栈维护当前打开的嵌套元素链，并持续推进光标 index
  private scan(text: string): readonly SvgElementNode[] | undefined {
    // roots 收集顶层闭合元素，stack 存放尚未闭合的祖先元素
    const roots: SvgElementNode[] = [];
    const stack: OpenElement[] = [];
    let index = 0;

    // 循环查找下一个左尖括号，同时检查根元素之外是否存在非空白文本
    for (;;) {
      const next = text.indexOf('<', index);
      // 栈为空代表处于根元素之外，若存在非空白的杂散文本则返回 undefined
      if (!stack.length && text.slice(index, next < 0 ? text.length : next).trim()) return undefined;
      if (next < 0) break;
      index = next;
      // 遇到注释块，直接跳过到结束标记之后
      if (text.startsWith('<!--', index)) index = this.after(text, '-->', index + 4);
      // 遇到 CDATA 段，要求位于元素内部，随后跳到结束标记之后
      else if (text.startsWith('<![CDATA[', index)) {
        if (!stack.length) return undefined;
        index = this.after(text, ']]>', index + 9);
      }
      // 遇到处理指令，直接跳到结束标记之后
      else if (text.startsWith('<?', index)) index = this.after(text, '?>', index + 2);
      // 遇到 DOCTYPE 等声明，交由 declaration 方法整体跳过
      else if (text.startsWith('<!', index)) index = this.declaration(text, index + 2);
      // 遇到闭合标签，弹栈核对标签名并将完成后的节点挂入父级
      else if (text.startsWith('</', index)) {
        const nameStart = index + 2;
        const tag = this.match(SvgOutlineParser.namePattern, text, nameStart);
        const close = this.skipSpace(text, nameStart + (tag?.length ?? 0));
        // 弹出栈顶正在等待闭合的开始标签
        const open = stack.pop();
        // 校验闭合标签名完整、以右尖括号收尾且与栈顶元素同名
        if (!tag || text[close] !== '>' || !open || open.tag !== tag) return undefined;
        index = close + 1;
        // 补齐元素结束偏移 end，并挂入新的栈顶父节点或顶层列表
        this.attach({ ...open, end: index }, stack, roots);
      // 遇到开始标签或自闭合标签
      } else {
        // 栈为空且已存在根元素时，说明出现多余根节点，返回 undefined
        if (!stack.length && roots.length) return undefined;
        const nameStart = index + 1;
        const tag = this.match(SvgOutlineParser.namePattern, text, nameStart);
        if (!tag) return undefined;
        // 创建待闭合节点，记录整体起始偏移和标签名选区偏移
        const element: OpenElement = { tag, start: index, nameStart, nameEnd: nameStart + tag.length, children: [] };
        // 扫描该标签的所有属性并提取 id，返回标签收尾符号的下标
        index = this.attributes(text, element);
        // 自闭合标签直接补齐 end 并挂载，普通开始标签则压入栈中等待闭合
        if (text.startsWith('/>', index)) { index += 2; this.attach({ ...element, end: index }, stack, roots); }
        else { index += 1; stack.push(element); }
      }
    }
    // 扫描结束时栈为空说明所有标签均已正确闭合，返回顶层节点列表
    return stack.length ? undefined : roots;
  }

  // 扫描开始标签内的全部属性直到标签收尾，提取 id 属性并校验属性唯一性
  private attributes(text: string, element: OpenElement): number {
    // 使用集合记录当前元素已出现的属性名，按大小写敏感规则校验重复属性
    const names = new Set<string>();
    let index = element.nameEnd;
    for (;;) {
      const next = this.skipSpace(text, index);
      // 遇到标签结束符号时返回该位置给主循环
      if (text.startsWith('/>', next) || text[next] === '>') return next;
      // 要求属性之前存在空白分隔
      if (next === index) throw new Error('attribute must be preceded by whitespace');
      const name = this.match(SvgOutlineParser.namePattern, text, next);
      if (!name) throw new Error('attribute name expected');
      // 同一元素内出现重复属性名时抛出错误
      if (names.has(name)) throw new Error('duplicate attribute');
      names.add(name);
      // 校验等号分隔符
      const equals = this.skipSpace(text, next + name.length);
      if (text[equals] !== '=') throw new Error('= expected');
      // 校验属性值由单引号或双引号包裹
      const quoteAt = this.skipSpace(text, equals + 1);
      const quote = text[quoteAt];
      if (quote !== '"' && quote !== "'") throw new Error('quoted value expected');
      // 查找成对的闭合引号，定位完整属性值
      const close = text.indexOf(quote, quoteAt + 1);
      if (close < 0) throw new Error('unterminated attribute value');
      const value = text.slice(quoteAt + 1, close);
      // 按 XML 语法规则校验属性值中不含左尖括号
      if (value.includes('<')) throw new Error('< in attribute value');
      // 遇到 id 属性时解码实体字符并写入节点
      if (name === 'id') element.id = this.decode(value);
      index = close + 1;
    }
  }

  // 将已闭合的节点追加到栈顶父元素的 children 中，栈为空时追加到 roots
  private attach(node: SvgElementNode, stack: readonly OpenElement[], roots: SvgElementNode[]): void {
    (stack.at(-1)?.children ?? roots).push(node);
  }

  // 跳过 DOCTYPE 声明，若包含方括号内部子集则先跳到右方括号后再定位最终右尖括号
  private declaration(text: string, from: number): number {
    const bracket = text.indexOf('[', from);
    const close = text.indexOf('>', from);
    if (close < 0) throw new Error('unterminated declaration');
    if (bracket >= 0 && bracket < close) return this.after(text, '>', this.after(text, ']', bracket + 1));
    return close + 1;
  }

  // 查找指定的结束标记 token 并返回它之后的字符下标
  private after(text: string, token: string, from: number): number {
    const found = text.indexOf(token, from);
    if (found < 0) throw new Error(`unterminated, expected ${token}`);
    return found + token.length;
  }

  // 使用粘性正则在指定下标 at 处原地匹配名称并返回结果
  private match(pattern: RegExp, text: string, at: number): string | undefined {
    pattern.lastIndex = at;
    return pattern.exec(text)?.[0] || undefined;
  }

  // 从下标 at 开始跳过连续空白字符，返回首个非空白字符的下标
  private skipSpace(text: string, at: number): number {
    SvgOutlineParser.space.lastIndex = at;
    SvgOutlineParser.space.exec(text);
    return SvgOutlineParser.space.lastIndex;
  }

  // 将 id 属性值中的命名实体与十进制、十六进制字符引用还原为真实字符
  private decode(value: string): string {
    const named: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, body: string) =>
      body.startsWith('#')
        ? String.fromCodePoint(
            Number.parseInt(
              body.slice(body[1] === 'x' || body[1] === 'X' ? 2 : 1),
              body[1]?.toLowerCase() === 'x' ? 16 : 10,
            ),
          )
        : named[body.toLowerCase()] ?? entity);
  }
}
