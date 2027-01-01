const revision = 'e7d0d46a728c8a21'
const files = [
  {
    "path": "/brush.woff2",
    "integrity": "sha256-L+e5+8ysj6XphQvtPUQtYUjU1f310yhc2klPE4+LbXo="
  },
  {
    "path": "/calendar-DvTJpWrW.js",
    "integrity": "sha256-Dd/AALBIEmJ+RNvyeevLWgYEgOXN7jJln2NIXEHfHKY="
  },
  {
    "path": "/icon-180.png",
    "integrity": "sha256-xhjAwYw1q+jyQBHi8wMmHwDbtLYVQTkRhtphsvvzAo8="
  },
  {
    "path": "/icon-192.png",
    "integrity": "sha256-Q/TapILaswijypp4D1DshUOabGDNnUBMYxGXVbxEbM8="
  },
  {
    "path": "/icon-512.png",
    "integrity": "sha256-zPQhSyscrf9Z2cA0Uu0Ec3zlDes3oYgfprW/tnLQ+T0="
  },
  {
    "path": "/index-D45ebhcn.css",
    "integrity": "sha256-XOZYs4FMv0Rkpd7FP2TeQfnFbH8KM/VljzOLvhbG4Pk="
  },
  {
    "path": "/index-Tj7N3gVE.js",
    "integrity": "sha256-wsWG9nPAkmID7iytPDzUzZWzZ2NCt+rUL+wYxVW7Ypo="
  },
  {
    "path": "/",
    "integrity": "sha256-Ze1oF/HWMtng9051UvRUHxJB21BZc6mSF6Xh2ildbwI="
  },
  {
    "path": "/landscape.webp",
    "integrity": "sha256-Z67w/WLDk1wqPbBXZNbQ4vLYGXV1XH5gDSwQrzhRLJ4="
  },
  {
    "path": "/manifest.webmanifest",
    "integrity": "sha256-Gq6omQmxMSvChxW5W7P5K3BB0nxxagQKf+qAV1jp7vY="
  },
  {
    "path": "/mark.svg",
    "integrity": "sha256-+eovZLcy366r0IQHfUm1yIcgDNi6IN/odzpj/+g/Tws="
  },
  {
    "path": "/moon.webp",
    "integrity": "sha256-OO2xNGj8sKqG71UH0qyybI/zhE3G78aYi/fYYAxtyJU="
  },
  {
    "path": "/paintings.webp",
    "integrity": "sha256-qU/gOBldQ85q2KyNJDNm6rl20+lWwI9gVUeXl/cI61s="
  },
  {
    "path": "/rolldown-runtime-DoHqwKmD.js",
    "integrity": "sha256-QffWfTpoN1YKAr6J9oBZ5SjHvN77w1VZ/Ca0+vjk87M="
  },
  {
    "path": "/ziwei-D_x7YKyb.js",
    "integrity": "sha256-5P1ldsexkOlHdVy5/bnhfuP+q3nOh09KTjAn6myNmRY="
  }
]
// files and revision are inserted by independent.mjs. Each release installs
// atomically and waits for tabs using the previous release to close.
// Pages projects share one origin. Restrict cache operations to this directory.
const scope = new URL(self.registration.scope).pathname
for (const file of files) file.path = scope + file.path.slice(1)
const prefix = 'guanwei-pages-' + encodeURIComponent(scope) + ':'
const name = prefix + revision
const paths = new Set(files.map(file => file.path))

function download(cache, entries) {
  return cache.addAll(entries.map(({path,integrity}) =>
    new Request(path, {cache:'reload', integrity, redirect:'error'})
  ))
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => download(cache, files)))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== name)
    await Promise.all(old.map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === scope + 'index.html' ? scope : url.pathname
  if (!paths.has(path)) return
  event.respondWith((async () => {
    const cache = await caches.open(name)
    const saved = await cache.match(path)
    if (saved) return saved
    await download(cache, files.filter(file => file.path === path))
    return cache.match(path)
  })())
})

// Recheck storage after a restart. Never report success with missing chunks.
self.addEventListener('message', event => {
  if (event.data !== 'check-offline' || !event.ports[0]) return
  const port = event.ports[0]
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(name)
      const saved = new Set((await cache.keys()).map(req => new URL(req.url).pathname))
      const missing = files.filter(file => !saved.has(file.path))
      if (missing.length) await download(cache, missing)
      port.postMessage(true)
    } catch {
      port.postMessage(false)
    }
  })())
})
