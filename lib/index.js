import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const ASSETS = path.join(ROOT, 'assets')
const CLIENT = path.join(HERE, 'widget.js')
const BASE = '/dsh-tps-gif-pet'
// 桌面端注入行会被当作 JS 文本执行（textContent），不能是 <script> 标签字符串
const INJECT_JS = "(function(){try{var d=document.body||document.head||document.documentElement;if(!d)return;var s=document.createElement('script');s.src='" + BASE + "/widget.js';s.onerror=function(){};d.appendChild(s)}catch(e){}})()"

function serveFile(res, file, type) {
  try {
    const buf = fs.readFileSync(file)
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
    res.end(buf)
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(String(err))
  }
}

export default {
  name: 'dsh-tps-gif-pet',
  apply(root) {
    // 先注册注入行：桌面端只在启动时收集一次 injection table
    root.effect(() => {
      const off = root.on('webserver/index-inject', (table) => {
        try {
          if (!Array.isArray(table)) return
          for (const row of table) {
            if (row && typeof row.text === 'string' && row.text.indexOf(BASE + '/widget.js') >= 0) return
          }
          table.push({
            kind: 'script',
            placement: 'body',
            text: INJECT_JS,
          })
        } catch (err) {}
      })
      return () => { try { off() } catch (err) {} }
    })

    root.inject(['webServer'], (ctx) => {
      const disposers = []
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: BASE + '/widget.js',
        handler: (req, res) => serveFile(res, CLIENT, 'application/javascript; charset=utf-8'),
      }))
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: BASE + '/spritesheet.png',
        handler: (req, res) => serveFile(res, path.join(ASSETS, 'spritesheet.png'), 'image/png'),
      }))
      disposers.push(ctx.webServer.register({
        kind: 'exact',
        path: BASE + '/xiaoyu.gif',
        handler: (req, res) => serveFile(res, path.join(ASSETS, 'xiaoyu.gif'), 'image/gif'),
      }))
      disposers.push(ctx.webServer.tapIndex((html) => {
        try {
          if (html.indexOf(BASE + '/widget.js') >= 0) return html
          const tag = '<script defer src="' + BASE + '/widget.js"></script>'
          if (html.indexOf('</body>') >= 0) return html.replace('</body>', tag + '</body>')
          return html + tag
        } catch (err) { return html }
      }))
      ctx.effect(() => () => {
        for (const d of disposers) { try { d() } catch (err) {} }
      })
    })
  },
}
