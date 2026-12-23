import { useEffect, useState } from 'react'
import { readFolders, suggestFolders, type Folder } from './folders'
import { isWebsite } from './shared'
import { Brand } from './ui'

type Page = {
  title: string
  url: string
  existing?: { id: string; folder: Folder }
  suggestions: Folder[]
}

async function suggest(): Promise<Page> {
  const folders = await readFolders()
  if (location.hash) {
    const [id, ...ids] = location.hash.slice(1).split(':')
    const [item] = await chrome.bookmarks.get(id)
    const folder = folders.find(f => f.id === item.parentId)
    if (!folder || !item.url) throw new Error('这条收藏已不可用。')
    const suggestions = ids.flatMap(id => folders.filter(f => f.id === id))
    return { title: item.title, url: item.url, existing: { id, folder }, suggestions }
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = tab.url
  if (!isWebsite(url)) throw new Error('请在想收藏的网页上打开知签。')
  const title = tab.title || new URL(url).hostname
  const saved = await chrome.bookmarks.search({ url })
  const latest = saved.filter(item => !item.unmodifiable).sort((a, b) => (b.dateAdded ?? 0) - (a.dateAdded ?? 0))[0]
  const existing = latest && { id: latest.id, folder: folders.find(f => f.id === latest.parentId)! }
  return { title, url, existing, suggestions: await suggestFolders(title, url, folders) }
}

export function FolderPicker({ onBack }: { onBack: () => void }) {
  const [page, setPage] = useState<Page>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState('')

  useEffect(() => {
    suggest().then(setPage).catch(error => setError(error.message))
  }, [])

  async function save(folder: Folder) {
    if (!page) return
    setSaving(true)
    setError('')
    try {
      const parentId = folder.id
      if (page.existing) {
        await chrome.bookmarks.move(page.existing.id, { parentId })
      } else {
        const result = await chrome.runtime.sendMessage({ type: 'saveBookmark', parentId, title: page.title, url: page.url })
        if (result.error) throw new Error(result.error)
      }
      setSaved(folder.path)
    } catch (error) {
      setError(String(error))
    } finally {
      setSaving(false)
    }
  }

  return <>
    <header><Brand/><button className="link" disabled={saving} onClick={onBack}>{location.hash ? '关闭' : '返回搜索'}</button></header>
    <main className="picker">
      {!page && !error && <p role="status">正在匹配已有的收藏分类…</p>}
      {error && <p role="alert">{error}</p>}
      {page && <>
        <b title={page.title}>{page.title}</b>
        {saved ? <p role="status">已保存至 {saved}</p> : <>
          <div className="caption">{page.existing ? '当前位于 ' + page.existing.folder.path : '当前网页尚未收藏'}</div>
          <h2>推荐分类</h2>
          {!page.suggestions.length && <p>没有找到合适的分类，可用 Chrome 星标手动选择。</p>}
          {page.suggestions.map(folder => {
            const current = page.existing?.folder.id === folder.id
            return <div className="folder" key={folder.id}>
              <span>{folder.path}</span>
              <button disabled={saving || current} onClick={() => save(folder)}>
                {current ? '已在此处' : page.existing ? '移到这里' : '收藏到这里'}
              </button>
            </div>
          })}
        </>}
      </>}
    </main>
    <footer>只在你选择文件夹后保存或移动收藏。{!location.hash && '相同网址有多条收藏时，仅移动最近添加的一条。'}</footer>
  </>
}
