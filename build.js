#!/usr/bin/env node
/**
 * build-sea.js
 * 一键打包 Node SEA
 * 用法: node build-sea.js
 */
const fs = require('fs')
const { spawnSync } = require('child_process')
const os = require('os')
const path = require('path')

function run(cmd, args = [], opts = { stdio: 'inherit' }) {
  const { status, error } = spawnSync(cmd, args, { shell: true, ...opts })
  if (status !== 0) throw new Error(`Command failed: ${cmd} ${args.join(' ')}`)
}

function exists(p) {
  return fs.existsSync(p)
}

const configName = process.argv[2]

if (!configName) {
  console.error('输入配置文件名')
  process.exit(1)
}
const CONFIG_FILE = 'sea-config-' + configName + '.json'

// 0. 读配置
if (!exists(CONFIG_FILE)) {
  console.error(`❌ 找不到配置文件 ${CONFIG_FILE}`)
  process.exit(1)
}
const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))
const blobFile = cfg.output || 'sea-prep.blob'
const OUT_BIN = blobFile.replace(/\.blob$/, '') // 最终可执行文件名

// 1. 生成 blob
console.log('🔧 生成 SEA blob ...')
run('node', ['--experimental-sea-config', CONFIG_FILE])
if (!exists(blobFile)) {
  console.error(`❌ 未生成 blob: ${blobFile}`)
  process.exit(1)
}

// 2. 复制 Node 二进制
const nodeExe = process.execPath
const outBinExt = os.platform() === 'win32' ? '.exe' : ''
const outFile = OUT_BIN + outBinExt
console.log(`📦 复制 Node -> ${outFile}`)
fs.copyFileSync(nodeExe, outFile)

// 3. 移除旧签名（macOS / Windows）
if (os.platform() === 'darwin') {
  console.log('🔓 移除 macOS 签名 ...')
  run('codesign', ['--remove-signature', outFile])
}
if (os.platform() === 'win32') {
  console.log('🔓 移除 Windows 签名 ...')
  try {
    run('signtool', ['remove', '/s', outFile], { stdio: 'pipe' })
  } catch {
    console.warn('⚠️  未找到 signtool，跳过签名移除')
  }
}

// 4. postject 注入
const postjectArgs = [
  outFile,
  'NODE_SEA_BLOB',
  blobFile,
  '--sentinel-fuse',
  'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2',
]
if (os.platform() === 'darwin') {
  postjectArgs.push('--macho-segment-name', 'NODE_SEA')
}
console.log('🚀 注入 blob ...')
run('npx', ['--yes', 'postject@1.0.0-alpha.6', ...postjectArgs])

// 5. 重新签名
if (os.platform() === 'darwin') {
  console.log('🔏 重新签名 ...')
  run('codesign', ['--sign', '-', outFile])
}
if (os.platform() === 'win32') {
  try {
    console.log('🔏 重新签名 ...')
    run('signtool', ['sign', '/fd', 'SHA256', outFile])
  } catch {
    console.warn('⚠️  未找到 signtool，跳过签名')
  }
}

console.log(`✅ 完成！${outFile} 已生成，可直接运行。`)
