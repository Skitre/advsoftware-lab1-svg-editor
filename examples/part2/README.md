# 第二部分演示 · 一个“开始”按钮里有几个元素？

![蓝色的开始按钮](start.svg)

在仓库根目录使用 Node.js 22 或更高版本。首次运行先执行 `npm ci`，然后运行下面这条命令。Windows PowerShell 可以把 `npm` 写成 `npm.cmd`。

```sh
npm run demo:part2
```

这条命令用[演示配置](plugins.config.json)加载插件，再把 [demo.commands](demo.commands) 逐行交给 CLI。所有修改都在内存中，可以重复演示。

## 第一步 · 预测 count 和 stats 的输出

```text
read examples/part2/start.svg
tree
count
stats
```

```text
svg (240x100)
└── g#flow
    └── g#n1 (box)
        ├── rect#n1-rect  x=30 y=18 w=180 h=64  fill=#2459b3
        └── text#n1-label  (120,58) "开始"  fill=#ffffff
4
rect: 1  text: 1  (total 2, containers 2)
```

- **为什么 count 是 4？** 从根节点往下数，有外层组、按钮组、底色矩形和文字。画布本身不计入。
- **为什么 stats 的 total 是 2？** [ShapeStatistics](../../plugins/command-stats/src/ShapeStatistics.ts) 把两个组单独计入 containers，total 只统计矩形和文字这两个叶子。

现场打开 [count/package.json](count/package.json)、[CountPlugin.ts](count/CountPlugin.ts) 和 [CountCommand.ts](count/CountCommand.ts)。清单声明 `count`，插件在 `activate` 中注册它，命令从快照读取元素总数。配置里的 `./count` 相对于配置文件解析，默认启动时不会加载它。

## 第二步 · 改的是按钮，哪一行会出现星号？

```text
set n1 fill #b45309
tree
undo
tree
```

第一次 `tree` 只有 **svg 根行**和 **rect#n1-rect** 带星号。第二次底色恢复为 `#2459b3`，两个星号都消失。可以按下面的顺序打开源码。

| 扩展点 | 在本例中做了什么 |
| --- | --- |
| [ShapeProvider](../../plugins/shape-box/src/BoxProvider.ts) | 读文件时，根据 `<g data-kind="box">` 和两个子部件恢复 Box。 |
| [Command](../../plugins/builtin-commands/src/BuiltinCommandsPlugin.ts) | `set` 解析三个参数，把 [SetEdit](../../plugins/builtin-commands/src/edits/SetEdit.ts) 交给会话。 |
| [AttributeHandler](../../plugins/shape-box/src/BoxAttributeHandler.ts) | 接管 Box 的 fill，把新颜色写到子矩形，按钮组自身的属性没有变化。 |
| [TreeDecorator](../../plugins/tree-star/src/ModifiedStar.ts) | 根行比较整份文档，组只比较自身和直接子节点的 id 顺序。撤销恢复到读取时的内容后，星号消失。 |

## 第三步 · 在查询之后撤销

```text
delete n1
count
undo
count
```

第一次只剩外层组，输出 **1**。查询没有调用 `session.edit`，所以 `undo` 撤销的是删除操作，按钮和两个部件一起恢复，第二次输出 **4**。

想边讲边输入，可以在仓库根目录运行 `npm run cli -- --config examples/part2/plugins.config.json`，再按上面的顺序输入命令。用 `help` 能看到 `count`，换成默认的 `npm run cli` 再输入 `help`，就能看到配置带来的区别。
