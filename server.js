#!/usr/bin/env node
const http = require('node:http')
const path = require('node:path')
const sea = require('node:sea')

// MIME 表
const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.ico': 'image/x-icon',
}

// html 里引用的资源路径，实际的二进制资源
const assets = new Map([
  ['/favicon.ico', Buffer.from(sea.getRawAsset('favicon.ico'))],
  ['/index.html', Buffer.from(sea.getRawAsset('index.html'))],
  ['/assets/index-asd.js', Buffer.from(sea.getRawAsset('index.js'))],
  ['/assets/index-qwe.css', Buffer.from(sea.getRawAsset('index.css'))],
])

http
  .createServer((req, res) => {
    const url = req.url === '/' ? '/index.html' : req.url

    console.log('\x1b[36m%s\x1b[0m', req.method, url)

    if (url) {
      const ext = path.extname(url)
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' })

      if (ext === '.html' || ext === '.js' || ext === '.css') {
        return res.end(assets.get(url).toString())
      }
      return res.end(assets.get(url))
    }

    // 404
    res.writeHead(404).end('Not Found')
  })
  .listen(8080, () => console.log('🚀 http://localhost:8080'))
