import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Brand } from './ui'
import { deepSeekOrigin, model, readDeepSeekKey } from './shared'

const storage = chrome.storage.local
function Options() {
  const [key, setKey] = useState<string>()
  const [message, setMessage] = useState('')
  useEffect(() => {
    readDeepSeekKey().then(setKey)
  }, [])

  async function disable() {
    await storage.remove('settings')
    setKey(undefined)
    setMessage('已移除 AI 配置。')
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const origins = [deepSeekOrigin + '/*']
    if (!await chrome.permissions.request({ origins })) return setMessage('没有获得访问权限，配置未保存。')
    const nextKey = String(form.get('key')).trim()
    await storage.set({ settings: { endpoint: deepSeekOrigin, key: nextKey } })
    setKey(nextKey)
    setMessage('配置已保存，可在插件弹窗中使用 AI 搜索。')
  }

  return <main>
    <header><Brand/><span>BookmarkM / 设置</span></header>
    <h1>AI 搜索</h1>
    <p>输入关键词时只在本机匹配。点击「AI 搜索」才会调用模型。</p>
    <section>
      <h2>DeepSeek 官方 API</h2>
      <p>{model} · 非思考模式 · 自动前缀缓存</p>
      <form key={key ? 'saved' : 'empty'} onSubmit={save} onChange={() => setMessage('')}>
        <label>DeepSeek API Key<input name="key" required pattern=".*\S.*" type="password" autoComplete="off" defaultValue={key}/></label>
        <p>每次 AI 搜索都会向 DeepSeek 发送搜索内容和全部网页收藏的标题、网址（不含查询参数和片段）及文件夹路径，可能产生费用。请确认这些信息适合分享给该服务商。密钥保存在本机。</p>
        <button>保存配置</button>
        {key && <button type="button" className="link" onClick={disable}>停用 AI 并移除配置</button>}
        <div role="status">{message}</div>
      </form>
    </section>
  </main>
}

createRoot(document.getElementById('root')!).render(<Options/>)
