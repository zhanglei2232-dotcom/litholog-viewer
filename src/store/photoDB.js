// IndexedDB helpers for persisting photo blobs across page refreshes

const DB_NAME = 'well-photos'
const STORE = 'photos'

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'name' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function savePhotos(photoImages) {
  // fetch all blobs BEFORE opening transaction (async fetch would auto-close tx)
  const records = await Promise.all(photoImages.map(async p => ({
    name: p.name, depth: p.depth, type: p.type,
    blob: await fetch(p.image.src).then(r => r.blob()),
  })))
  const db = await openDB()
  const tx = db.transaction(STORE, 'readwrite')
  const store = tx.objectStore(STORE)
  store.clear()
  for (const r of records) store.put(r)
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
  })
}

export async function loadPhotos() {
  const db = await openDB()
  const tx = db.transaction(STORE, 'readonly')
  const all = await new Promise((resolve, reject) => {
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return Promise.all(all.map(({ name, depth, type, blob }) => new Promise(resolve => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => resolve({ name, depth, type, image: img, loaded: true })
    img.onerror = () => resolve(null)
    img.src = url
  }))).then(results => results.filter(Boolean))
}

export async function clearPhotos() {
  const db = await openDB()
  const tx = db.transaction(STORE, 'readwrite')
  tx.objectStore(STORE).clear()
}
