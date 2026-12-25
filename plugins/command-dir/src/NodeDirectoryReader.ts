import { readdirSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import type { DirectoryEntry, DirectoryReader, EntryKind } from './DirectoryReader.js';

/**
 * 将 node:fs 的 Dirent 适配为命令使用的 DirectoryEntry。只判断条目自身的类型，
 * 不跟随符号链接，因此指向目录的链接也会显示为链接。
 */
export class NodeDirectoryReader implements DirectoryReader {
  list(path: string): readonly DirectoryEntry[] {
    return readdirSync(path, { withFileTypes: true }).map(entry => ({ name: entry.name, kind: this.kind(entry) }));
  }

  private kind(entry: Dirent): EntryKind {
    if (entry.isDirectory()) return 'directory';
    if (entry.isFile()) return 'file';
    if (entry.isSymbolicLink()) return 'symlink';
    return 'other';
  }
}
