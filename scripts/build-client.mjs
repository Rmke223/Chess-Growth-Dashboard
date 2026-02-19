import { build, context } from 'esbuild'
import { mkdir, rm, writeFile, cp } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'

const isWatch = process.argv.includes('--watch')
const root = process.cwd()
const distDir = path.join(root, 'dist')
const assetsDir = path.join(distDir, 'assets')
const publicDir = path.join(root, 'public')

const indexHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="/favicon.ico" />
    <link rel="stylesheet" href="/assets/main.css" />
    <title>Chess Dashboard</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/main.js"></script>
  </body>
</html>
`

async function prepareDist() {
  await rm(distDir, { recursive: true, force: true })
  await mkdir(assetsDir, { recursive: true })
  await writeFile(path.join(distDir, 'index.html'), indexHtml, 'utf8')
  if (existsSync(publicDir)) {
    await cp(publicDir, distDir, { recursive: true })
  }
}

const buildConfig = {
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: false,
  sourcemap: true,
  format: 'esm',
  loader: {
    '.js': 'jsx',
    '.jsx': 'jsx'
  },
  entryNames: 'main',
  assetNames: 'assets/[name]',
  outdir: assetsDir,
  logLevel: 'info'
}

await prepareDist()

if (isWatch) {
  const ctx = await context(buildConfig)
  await ctx.watch()
  console.log('Watching and rebuilding client with esbuild...')
} else {
  await build(buildConfig)
}
