import { useEffect, useState } from 'react'
import { readBookmarks, type Bookmark } from './shared'
import './style.css'

export function Brand() {
  return <strong className="brand"><svg width="28" height="28" viewBox="0 0 28 28" fill="none">
    <rect width="28" height="28" rx="8" fill="#146956"/>
    <path d="M8 21V7h12v14l-6-4z" fill="#fff"/>
    <path d="M14 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#146956"/>
  </svg>知签</strong>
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
