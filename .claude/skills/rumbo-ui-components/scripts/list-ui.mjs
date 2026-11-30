#!/usr/bin/env node
// Lists the UI kit as it is on disk: every file in src/components/ui (plus the shared icon and nav
// helpers) with its exports and the first line of each export's doc comment.
// Run from the repo root: node .claude/skills/rumbo-ui-components/scripts/list-ui.mjs
// The catalog in references/catalog.md can fall behind; this cannot.

import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const dirs = ['src/components/ui']
const extra = ['src/components/icon.tsx', 'src/components/nav-icon.tsx', 'src/components/app-shell.tsx']

const files = [
  ...dirs.flatMap((dir) =>
    existsSync(join(root, dir))
      ? readdirSync(join(root, dir))
          .filter((name) => /\.(tsx?|css)$/.test(name))
          .sort()
          .map((name) => join(dir, name))
      : [],
  ),
  ...extra.filter((file) => existsSync(join(root, file))),
]

if (files.length === 0) {
  console.error('No UI kit found. Run this from the repo root.')
  process.exit(1)
}

const exportPattern = /^export\s+(?:async\s+)?(?:function|const|type|class)\s+([A-Za-z0-9_]+)/

for (const file of files) {
  const lines = readFileSync(join(root, file), 'utf8').split('\n')
  const client = lines.slice(0, 3).some((line) => line.includes("'use client'"))
  console.log(`\n${file}${client ? '  (client)' : ''}`)
  lines.forEach((line, index) => {
    const match = line.match(exportPattern)
    if (!match) return
    // Walk up to the doc comment right above the export, if any.
    let doc = ''
    let cursor = index - 1
    if (lines[cursor]?.trim().endsWith('*/')) {
      while (cursor >= 0 && !lines[cursor].includes('/**')) cursor -= 1
      doc = (lines[cursor] ?? '').replace(/^\s*\/\*\*\s?/, '').replace(/\*\/\s*$/, '').trim()
      if (!doc) doc = (lines[cursor + 1] ?? '').replace(/^\s*\*\s?/, '').trim()
    }
    console.log(`  ${match[1]}${doc ? ` — ${doc}` : ''}`)
  })
}

// Icons available to <Icon name>: the keys of LINE_PATHS.
const iconFile = join(root, 'src/components/icon.tsx')
if (existsSync(iconFile)) {
  const source = readFileSync(iconFile, 'utf8')
  const block = source.match(/const LINE_PATHS = \{([\s\S]*?)\} as const/)
  if (block) {
    const names = [...block[1].matchAll(/^\s+([A-Za-z0-9]+):/gm)].map((m) => m[1])
    console.log(`\nIcons (${names.length}): ${names.join(', ')}`)
  }
}
