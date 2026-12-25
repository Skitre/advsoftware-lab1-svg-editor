// CLI 的装配入口。具体插件包集中在这里引入，内核只通过扩展点调用它们。
import builtinCommands from '@svgframe/plugin-builtin-commands';
import builtinCommandsPackage from '@svgframe/plugin-builtin-commands/package.json' with { type: 'json' };
import builtinShapes from '@svgframe/plugin-builtin-shapes';
import builtinShapesPackage from '@svgframe/plugin-builtin-shapes/package.json' with { type: 'json' };
import commandDir from '@svgframe/plugin-command-dir';
import commandDirPackage from '@svgframe/plugin-command-dir/package.json' with { type: 'json' };
import commandStats from '@svgframe/plugin-command-stats';
import commandStatsPackage from '@svgframe/plugin-command-stats/package.json' with { type: 'json' };
import shapeBox from '@svgframe/plugin-shape-box';
import shapeBoxPackage from '@svgframe/plugin-shape-box/package.json' with { type: 'json' };
import treeStar from '@svgframe/plugin-tree-star';
import treeStarPackage from '@svgframe/plugin-tree-star/package.json' with { type: 'json' };
import { EditorApplication } from './host/EditorApplication.js';
import { LaunchOptions } from './host/LaunchOptions.js';
import type { PluginSource } from './host/PluginInstaller.js';
import { StreamDiagnostics } from './host/StreamDiagnostics.js';

const diagnostics = new StreamDiagnostics(process.stderr);
const app = new EditorApplication(diagnostics);

// 两种启动方式都先装内置插件。即使配置列表为空，仍能创建基础图形并编辑文档。
const builtins: readonly PluginSource[] = [
  { module: '@svgframe/plugin-builtin-shapes', plugin: builtinShapes, packageJson: builtinShapesPackage },
  { module: '@svgframe/plugin-builtin-commands', plugin: builtinCommands, packageJson: builtinCommandsPackage },
];

// 方式 A 按数组顺序激活可选插件。方式 B 用配置列表替换这个数组，两者共用安装器。
const codeAssembled: readonly PluginSource[] = [
  { module: '@svgframe/plugin-command-stats', plugin: commandStats, packageJson: commandStatsPackage },
  { module: '@svgframe/plugin-command-dir', plugin: commandDir, packageJson: commandDirPackage },
  { module: '@svgframe/plugin-shape-box', plugin: shapeBox, packageJson: shapeBoxPackage },
  { module: '@svgframe/plugin-tree-star', plugin: treeStar, packageJson: treeStarPackage },
];

let options = LaunchOptions.parse([]);
try { options = LaunchOptions.parse(process.argv.slice(2)); }
catch (error) { diagnostics.error(error instanceof Error ? error.message : String(error)); process.exit(2); }

for (const source of builtins) await app.installer.install(source);
if (options.configPath === undefined) for (const source of codeAssembled) await app.installer.install(source);
else await app.loader.load(options.configPath);

if (options.listPlugins) {
  for (const name of app.installer.installed()) process.stdout.write(`${name}\n`);
  process.exit(0);
}

const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
const success = await app.run(process.stdin, process.stdout, process.stderr, interactive);
if (!success && !interactive) process.exitCode = 1;
