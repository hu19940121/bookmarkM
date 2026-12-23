export const deepSeekOrigin = 'https://api.deepseek.com'
export const model = 'deepseek-flash'

export async function readDeepSeekKey(): Promise<string | undefined> {
  const { settings } = await chrome.storage.local.get('settings') as {
    settings?: { endpoint: string; key: string }
  }
  if (settings && new URL(settings.endpoint).origin === deepSeekOrigin) return settings.key
}

export type Bookmark = {
  id: string
  title: string
  url: string
  folder: string
  date: number
}

export function isWebsite(url?: string): url is string {
  return !!url && /^https?:\/\//i.test(url)
}

export async function readBookmarks() {
  const tree = await chrome.bookmarks.getTree()
  const items: Bookmark[] = []
  function visit(nodes: chrome.bookmarks.BookmarkTreeNode[], folder: string) {
    for (const node of nodes) {
      if (node.children) visit(node.children, [folder, node.title].filter(Boolean).join(' / '))
      if (isWebsite(node.url)) {
        items.push({
          id: node.id, title: node.title, url: node.url, folder,
          date: node.dateAdded ?? 0
        })
      }
    }
  }
  visit(tree, '')
  return items.sort((a, b) => b.date - a.date)
}
