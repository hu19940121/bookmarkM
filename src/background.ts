import { readFolders, suggestFolders } from './folders'
import { isWebsite } from './shared'

let importing = false
chrome.bookmarks.onImportBegan.addListener(() => { importing = true })
chrome.bookmarks.onImportEnded.addListener(() => { importing = false })

// 从知签手动选好分类后保存，不再重复推荐。
const manual = new Set<string>()
chrome.runtime.onMessage.addListener((message, _, reply) => {
  if (message.type !== 'saveBookmark') return
  const { parentId, title, url } = message
  manual.add(url)
  chrome.bookmarks.create({ parentId, title, url }).then(
    () => reply({}),
    error => {
      manual.delete(url)
      reply({ error: error.message })
    }
  )
  return true
})

chrome.bookmarks.onCreated.addListener(async (id, item) => {
  if (!isWebsite(item.url) || manual.delete(item.url) || importing || item.unmodifiable) return
  const { automatic } = await chrome.storage.local.get('automatic')
  if (!automatic || await chrome.notifications.getPermissionLevel() !== 'granted') return

  const title = item.title || new URL(item.url).hostname
  let message: string
  let notificationId = id
  try {
    const suggestions = await suggestFolders(title, item.url, await readFolders())
    if (suggestions.length) {
      notificationId = [id, ...suggestions.map(folder => folder.id)].join(':')
      message = '建议归入 ' + suggestions[0].path + '。点击查看并确认。'
    } else {
      message = '没有找到合适的分类，已保留当前文件夹。'
    }
  } catch (error) {
    message = '分类推荐失败，' + String(error)
  }
  const saved = await chrome.bookmarks.search({ url: item.url })
  if (!saved.some(node => node.id === id) || !(await chrome.storage.local.get('automatic')).automatic) return
  await chrome.notifications.create(notificationId, {
    type: 'basic', iconUrl: 'icons/128.png', title: '知签 · ' + title, message
  })
})

chrome.notifications.onClicked.addListener(id => {
  if (id.includes(':')) {
    void chrome.windows.create({
      url: chrome.runtime.getURL('popup.html#' + id),
      type: 'popup', width: 460, height: 440
    })
  }
  void chrome.notifications.clear(id)
})
