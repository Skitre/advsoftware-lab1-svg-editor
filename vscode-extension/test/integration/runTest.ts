/**
 * 文件作用：这是真实 VS Code 集成测试的启动脚本。
 * 它调用 @vscode/test-electron 拉起本机或自动下载的 VS Code 进程，
 * 加载本扩展并以独立临时目录打开 examples 工作区，随后运行 suite.js 执行端到端验证。
 */
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runTests } from '@vscode/test-electron';

// 从编译输出路径向上退三层定位到扩展根目录
const root = resolve(__dirname, '../../..');
// 优先采用环境变量指定的 VS Code 路径，其次复用 macOS 默认安装路径
const local = process.env.VSCODE_EXECUTABLE ?? '/Applications/Visual Studio Code.app/Contents/MacOS/Code';

runTests({
  ...(existsSync(local) ? { vscodeExecutablePath: local } : {}),
  // 指定待测试的开发扩展根目录
  extensionDevelopmentPath: root,
  // 指定在扩展宿主进程内执行的测试入口脚本
  extensionTestsPath: join(__dirname, 'suite.js'),
  // 启动参数依次打开 examples 工作区、禁用其他扩展、跳过欢迎页并分配独立临时用户数据目录
  launchArgs: [join(root, 'examples'), '--disable-extensions', '--skip-welcome', '--user-data-dir', mkdtempSync(join(tmpdir(), 'svg-vscode-'))],
}).catch(error => { console.error(error); process.exit(1); });
