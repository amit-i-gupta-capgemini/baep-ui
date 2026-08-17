import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function jsonApiPlugin(): Plugin {
  const usersFilePath = path.resolve(__dirname, 'src/data/users.json')
  const assetsFilePath = path.resolve(__dirname, 'src/data/assets.json')

  const handleEntityApi = (
    req: import('node:http').IncomingMessage,
    res: import('node:http').ServerResponse,
    filePath: string
  ) => {
    const method = req.method
    const url = req.url || '/'
    const cleanPath = url.split('?')[0]
    const urlParts = cleanPath.split('/').filter(Boolean)
    const entityId = urlParts[0] // e.g. /:id

    const readData = () => {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8')
        return JSON.parse(raw)
      } catch {
        return []
      }
    }

    const writeData = (data: unknown) => {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
    }

    if (method === 'GET') {
      const items = readData()
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(items))
      return
    }

    if (method === 'POST') {
      let body = ''
      req.on('data', chunk => {
        body += chunk
      })
      req.on('end', () => {
        try {
          const newItem = JSON.parse(body)
          const items = readData()
          items.unshift(newItem)
          writeData(items)
          res.setHeader('Content-Type', 'application/json')
          res.statusCode = 201
          res.end(JSON.stringify(newItem))
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Invalid JSON body' }))
        }
      })
      return
    }

    if (method === 'PUT' && entityId) {
      let body = ''
      req.on('data', chunk => {
        body += chunk
      })
      req.on('end', () => {
        try {
          const updatedData = JSON.parse(body)
          const items = readData()
          const idx = items.findIndex((item: { id: string }) => item.id === entityId)
          if (idx !== -1) {
            items[idx] = { ...items[idx], ...updatedData }
            writeData(items)
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(items[idx]))
          } else {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'Item not found' }))
          }
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Invalid JSON body' }))
        }
      })
      return
    }

    if (method === 'DELETE' && entityId) {
      const items = readData()
      const filtered = items.filter((item: { id: string }) => item.id !== entityId)
      writeData(filtered)
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ success: true, id: entityId }))
      return
    }

    res.statusCode = 405
    res.end(JSON.stringify({ error: 'Method Not Allowed' }))
  }

  return {
    name: 'json-api-middleware',
    configureServer(server) {
      // GET /api/me - Get current user by ID from header
      server.middlewares.use('/api/me', (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method Not Allowed' }))
          return
        }

        const userId = req.headers['x-user-id'] as string
        if (!userId) {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Missing x-user-id header' }))
          return
        }

        try {
          const users = JSON.parse(fs.readFileSync(usersFilePath, 'utf-8'))
          const user = users.find((u: { id: string }) => u.id === userId)

          if (!user) {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'User not found' }))
            return
          }

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(user))
        } catch {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Failed to read users' }))
        }
      })

      server.middlewares.use('/api/users', (req, res) => {
        handleEntityApi(req, res, usersFilePath)
      })

      server.middlewares.use('/api/assets', (req, res) => {
        handleEntityApi(req, res, assetsFilePath)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), jsonApiPlugin()],
  server: {
    port: 5173,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
