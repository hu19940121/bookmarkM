import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FolderPicker } from './FolderPicker'
import { Brand, useBookmarks } from './ui'
import { searchWithAI, type SearchResult } from './ai'
import type { Bookmark } from './shared'

function search(items: Bookmark[], query: string) {
  const words = query.toLowerCase().trim().split(/\s+/)
  return items.map(item => {
    const fields = [item.title, item.folder, item.url].map(field => field.toLowerCase())
    let score = 0
    for (const word of words) {
      const index = fields.findIndex(field => field.includes(word))
      if (index < 0) return { item, score: 0 }
      score += fields.length - index
    }
    return { item, score }
  }).filter(row => row.score).sort((a, b) => b.score - a.score).map(row => row.item)
}

function SearchLoading() {
  return <div className="search-loading" role="status">
    <div className="card-stack" aria-hidden="true">
      <img src="/icons/mark.svg" width="52" height="52" alt=""/>
    </div>
    正在查找相关收藏
  </div>
}

function Popup() {
  const items = useBookmarks()
  const [picking, setPicking] = useState(false)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(40)
  const [matches, setMatches] = useState<SearchResult>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const local = useMemo(() => items && query.trim() ? search(items, query) : items, [items, query])
  const results = matches?.items ?? local
  const usage = matches?.usage

  async function runSearch() {
    setLoading(true)
    setMatches(undefined)
    setError('')
    setLimit(40)
    try {
      setMatches(await searchWithAI(query.trim()))
    } catch (error) {
      setError(error instanceof SyntaxError ? 'AI 返回的结果无法解析，请重试。' : String(error))
    } finally {
      setLoading(false)
    }
  }

  const settings = () => chrome.runtime.openOptionsPage()
  if (picking) return <FolderPicker onBack={() => {
    setPicking(false)
    setMatches(undefined)
  }}/>

  return <>
    <header>
      <Brand/>
      <div>
        <button className="link" disabled={loading} onClick={() => setPicking(true)}>✦ 推荐分类</button>
        <button className="link" onClick={settings}>AI 设置</button>
      </div>
    </header>
    <div className="search">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
      </svg>
      <input autoFocus type="search" aria-label="搜索收藏" placeholder="输入关键词或描述网站功能" readOnly={loading}
        value={query} onChange={event => { setQuery(event.target.value); setLimit(40); setMatches(undefined); setError('') }}
        onKeyDown={event => {
          if (!loading && event.key === 'Enter' && !event.nativeEvent.isComposing && results?.length)
            void chrome.tabs.create({ url: results[0].url })
        }}/>
      <button disabled={loading || !query.trim() || !items?.length} onClick={runSearch}>
        {loading ? '搜索中…' : 'AI 搜索'}
      </button>
    </div>
    {loading ? <SearchLoading/> : <>
      <div className="caption">
        {matches ? 'AI 搜索结果' : query.trim() ? '本地匹配' : '最近收藏'} · {results?.length ?? 0}
        {matches && <button className="link" onClick={() => setMatches(undefined)}>返回本地结果</button>}
      </div>
      {usage && <div className="caption">
        输入 Token · 缓存命中 {usage.prompt_cache_hit_tokens} · 未命中 {usage.prompt_cache_miss_tokens}
      </div>}
      <main key={query}>
        {error && <p role="alert">{error}</p>}
        {!results ? <p>正在读取收藏…</p> : !results.length ?
          <p>{items?.length ? '没有匹配的收藏，换个说法试试。' : '暂无网页收藏。'}</p> :
          results.slice(0, limit).map(item => {
            const host = new URL(item.url).hostname.replace(/^www\./, '')
            return <a key={item.id} href={item.url} target="_blank" rel="noreferrer" title={item.url}>
              <span className="letter">{host[0]?.toUpperCase()}</span>
              <div className="detail">
                <b>{item.title || host}</b>
                <small>{host} · {item.folder}</small>
              </div>
            </a>
          })}
        {results && results.length > limit && <button className="link more" onClick={() => setLimit(limit + 40)}>显示更多</button>}
      </main>
    </>}
    <footer>AI 搜索会发送查询和全部网页收藏。推荐分类仅发送当前页标题、网址和文件夹路径给 DeepSeek。网址均去除查询参数和片段。</footer>
  </>
}

createRoot(document.getElementById('root')!).render(location.hash ? <FolderPicker onBack={() => window.close()}/> : <Popup/>)
