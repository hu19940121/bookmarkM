import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Brand } from './ui'
import type { Settings } from './shared'

const storage = chrome.storage.local
function Options() {
  const [settings, setSettings] = useState<Settings>()
  const [message, setMessage] = useState('')
  useEffect(() => {
    storage.get('settings').then(data => setSettings(data.settings as Settings | undefined))
  }, [])

  async function disable() {
    await storage.remove('settings')
    setSettings(undefined)
    setMessage('已移除 AI 配置。')
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const endpoint = new URL(String(form.get('endpoint')).trim())
    if (endpoint.protocol !== 'https:') return setMessage('请输入 HTTPS 接口地址。')
    if (settings && String(form.get('key')).trim() === settings.key &&
        endpoint.origin !== new URL(settings.endpoint).origin) {
      return setMessage('更换服务商前，请先停用旧配置并重新填写密钥。')
    }
    const origins = [endpoint.protocol + '//' + endpoint.hostname + '/*']
    if (!await chrome.permissions.request({ origins })) return setMessage('没有获得访问权限，配置未保存。')
    const next: Settings = {
      endpoint: endpoint.href,
      model: String(form.get('model')).trim(), key: String(form.get('key')).trim()
    }
    await storage.set({ settings: next })
    setSettings(next)
    setMessage('配置已保存，可在插件弹窗中使用 AI 搜索。')
  }

  return <main>
    <header><Brand/><span>BookmarkM / 设置</span></header>
    <h1>AI 搜索</h1>
    <p>输入关键词时只在本机匹配。点击「AI 搜索」才会调用模型。</p>
    <section>
      <h2>模型配置</h2>
      <form key={JSON.stringify(settings)} onSubmit={save} onChange={() => setMessage('')}>
        <label>接口地址 · 兼容 OpenAI Chat Completions
          <input name="endpoint" type="url" required defaultValue={settings?.endpoint}
            placeholder="https://api.openai.com/v1/chat/completions"/>
        </label>
        <label>模型名称<input name="model" required pattern=".*\S.*" defaultValue={settings?.model} placeholder="填写服务商提供的模型 ID"/></label>
        <label>API Key<input name="key" required pattern=".*\S.*" type="password" autoComplete="off" defaultValue={settings?.key}/></label>
        <p>每次 AI 搜索都会向上述接口发送搜索内容和全部网页收藏的标题、网址（不含查询参数和片段）及文件夹路径，可能产生费用。请确认这些信息适合分享给该服务商。密钥保存在本机。</p>
        <button>保存配置</button>
        {settings && <button type="button" className="link" onClick={disable}>停用 AI 并移除配置</button>}
        <div role="status">{message}</div>
      </form>
    </section>
  </main>
}

createRoot(document.getElementById('root')!).render(<Options/>)
