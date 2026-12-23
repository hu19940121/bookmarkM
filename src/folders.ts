import { recommendFolders } from './ai'

export type Folder = { id: string; path: string }

export async function readFolders() {
  const folders: Folder[] = []
  function visit(nodes: chrome.bookmarks.BookmarkTreeNode[], parent: string) {
    for (const node of nodes) {
      if (!node.children || node.unmodifiable) continue
      const path = parent ? parent + ' / ' + node.title : node.title
      folders.push({ id: node.id, path })
      visit(node.children, path)
    }
  }
  const [root] = await chrome.bookmarks.getTree()
  visit(root.children!, '')
  return folders
}

export async function suggestFolders(title: string, url: string, folders: Folder[]) {
  if (!folders.length) throw new Error('没有可用的收藏文件夹。')
  const ids = await recommendFolders(folders.map(f => f.path), title, new URL(url))
  return ids.map(id => folders[id])
}
