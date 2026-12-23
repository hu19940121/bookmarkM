import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { verifyKey } from './ai'
import { Brand } from './ui'
import { deepSeekOrigin, readDeepSeekKey } from './shared'
import './options.css'

const paths = {
  key: 'M14 13a6 6 0 1 0-3-3L3 18v3h4v-3h3v-2z M16 7h.01',
  folder: 'M3 8V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8h9 M12 11v6 M9 14h6',
  shield: 'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M9 12l2 2 4-5',
  eye: 'M2 12Q12-3 22 12 12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hidden: 'M3 3l18 18 M9 5.5Q16 3 22 12l-3 4 M5 8l-3 4q6 9 14 6 M10 10a3 3 0 0 0 4 4',
  check: 'M5 12l4 4L19 6',
  chevron: 'M6 9l6 6 6-6'
}

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}

const storage = chrome.storage.local
const origins = [deepSeekOrigin + '/*']

function Options() {
  const [key, setKey] = useState<string>()
  const [draft, setDraft] = useState('')
  const [checking, setChecking] = useState(false)
  const [verification, setVerification] = useState<{ ok: boolean; text: string }>()
  const [visible, setVisible] = useState(false)
  const [automatic, setAutomatic] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    readDeepSeekKey().then(saved => {
      setKey(saved)
      setDraft(saved ?? '')
    })
    storage.get('automatic').then(data => setAutomatic(data.automatic === true))
  }, [])

  async function verify() {
    setChecking(true)
    setVerification(undefined)
    try {
      if (!await chrome.permissions.request({ origins })) throw new Error('请允许知签访问 DeepSeek 后再验证。')
      await verifyKey(draft.trim())
      setVerification({ ok: true, text: '验证通过，密钥可用。' })
    } catch (error) {
      const text = error instanceof TypeError ? '无法连接 DeepSeek，请检查网络后重试。'
        : error instanceof DOMException && error.name === 'TimeoutError' ? '验证超时，请稍后重试。'
        : error instanceof Error ? error.message : String(error)
      setVerification({ ok: false, text })
    } finally {
      setChecking(false)
    }
  }

  async function disable() {
    await storage.remove(['settings', 'automatic'])
    setAutomatic(false)
    setVisible(false)
    setKey(undefined)
    setDraft('')
    setVerification(undefined)
    setMessage('已停用 AI，本机密钥已清除。')
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (checking) return
    if (!await chrome.permissions.request({ origins })) return setMessage('需要允许知签访问 DeepSeek，才能保存设置。')
    const nextKey = draft.trim()
    await storage.set({ settings: { endpoint: deepSeekOrigin, key: nextKey }, automatic })
    setVisible(false)
    setDraft(nextKey)
    setKey(nextKey)
    setMessage('设置已保存。')
  }

  return <>
    <header className="topbar">
      <div><Brand/><span>BookmarkM</span><span>扩展设置</span></div>
    </header>
    <main>
      <div className="intro">
        <h1>AI 设置</h1>
        <p>忘了网站名？描述一下它能做什么，知签帮你找回收藏。</p>
      </div>
      <form onSubmit={save} onChange={() => setMessage('')}>
        <section>
          <div className="setting-row">
            <span className="symbol"><Icon name="key"/></span>
            <div>
              <h2>连接 DeepSeek</h2>
              <p>保存密钥后，就可以使用 AI 搜索和分类推荐。</p>
            </div>
            <span className={key ? 'state configured' : 'state'}>{draft.trim() !== (key ?? '') ? '未保存' : key ? '已保存' : '未设置'}</span>
          </div>
          <label htmlFor="api-key">DeepSeek 密钥</label>
          <div className="key-row">
            <div className="secret">
              <input id="api-key" name="key" required pattern=".*\S.*" type={visible ? 'text' : 'password'}
                placeholder="粘贴你的 DeepSeek 密钥" autoComplete="off" spellCheck={false} readOnly={checking}
                value={draft} onChange={event => { setDraft(event.target.value); setVerification(undefined) }}/>
              <button type="button" aria-label={visible ? '隐藏密钥' : '显示密钥'} onClick={() => setVisible(!visible)}>
                <Icon name={visible ? 'hidden' : 'eye'}/>
              </button>
            </div>
            <button type="button" className="verify" disabled={checking || !draft.trim()} onClick={verify}>
              {checking ? '验证中…' : '验证密钥'}
            </button>
          </div>
          <div role="status">
            {verification && <p className={verification.ok ? 'verified' : 'verify-error'}>{verification.text}</p>}
          </div>
          <p className="hint">密钥保存在本机。验证会向 DeepSeek 发送一条简短测试消息，可能产生少量费用，不会发送收藏或自动保存密钥。</p>
        </section>
        <section>
          <div className="setting-row">
            <span className="symbol folder-icon"><Icon name="folder"/></span>
            <div>
              <h2><label htmlFor="automatic">自动推荐分类</label></h2>
              <p id="auto-help">收藏新网页时，知签会推荐合适的收藏夹。</p>
            </div>
            <input id="automatic" type="checkbox" role="switch" aria-describedby="auto-help"
              checked={automatic} onChange={event => setAutomatic(event.target.checked)}/>
          </div>
          <div className="notice-panel" aria-hidden={!automatic}>
            <div><p className="notice">需要允许 Chrome 发送通知，自动推荐才会生效。点击通知查看建议，只有你手动确认后才会移动收藏。</p></div>
          </div>
        </section>
        <details>
          <summary><Icon name="shield"/>数据与费用说明<Icon name="chevron"/></summary>
          <p><strong>普通搜索</strong>只在本机查找，不会联网，也不会发送你的收藏。</p>
          <p><strong>AI 搜索</strong>会把搜索内容，以及全部网页收藏的标题、网址和文件夹路径发送给 DeepSeek。</p>
          <p><strong>分类推荐</strong>只向 DeepSeek 发送待分类网页的标题、网址和已有文件夹路径，不发送其他收藏。</p>
          <p>发送网址时会自动去掉问号和井号后面的内容。每次使用 AI 搜索或分类推荐（含自动推荐），都会通过你的 DeepSeek 账号发起请求，DeepSeek 可能收取费用。</p>
        </details>
        <div className="actions">
          {key && <button type="button" className="remove" disabled={checking} onClick={disable}>停用 AI 并清除密钥</button>}
          <span role="status">{message}</span>
          <button type="submit" disabled={checking}><Icon name="check"/>保存设置</button>
        </div>
      </form>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<Options/>)
