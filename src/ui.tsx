import { useEffect, useState } from 'react'
import { readBookmarks, type Bookmark } from './shared'
import './style.css'

export function Brand() {
  return <strong className="brand"><img src="/icons/mark.svg" width="32" height="32" alt=""/>知签</strong>
}

export function useBookmarks() {
  const [items, setItems] = useState<Bookmark[]>()
  useEffect(() => {
    const refresh = () => { void readBookmarks().then(setItems) }
    const events = [chrome.bookmarks.onCreated, chrome.bookmarks.onRemoved,
      chrome.bookmarks.onChanged, chrome.bookmarks.onMoved]
    refresh()
    events.forEach(event => event.addListener(refresh))
    return () => events.forEach(event => event.removeListener(refresh))
  }, [])
  return items
}
