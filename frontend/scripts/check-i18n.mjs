// Kiểm tra bản dịch: 3 file vi/en/ja có đủ và trùng key, mọi t('...') trong code đều có key,
// và các biến {{...}} giống nhau giữa các ngôn ngữ. Chạy: npm run check:i18n
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const LANGS = ['vi', 'en', 'ja']
const load = (l) => JSON.parse(readFileSync(join(root, 'i18n', 'locales', `${l}.json`), 'utf8'))

const flatten = (obj, prefix = '', out = {}) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object') flatten(v, key, out)
    else out[key] = String(v)
  }
  return out
}

const dicts = Object.fromEntries(LANGS.map((l) => [l, flatten(load(l))]))
const errors = []
const base = Object.keys(dicts.vi)
const vars = (s) => [...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort().join(',')

for (const l of LANGS) {
  for (const k of base) {
    if (!(k in dicts[l])) errors.push(`[${l}] thiếu key: ${k}`)
    else if (!dicts[l][k].trim()) errors.push(`[${l}] key rỗng: ${k}`)
    else if (vars(dicts[l][k]) !== vars(dicts.vi[k])) errors.push(`[${l}] biến khác bản vi: ${k}`)
  }
  for (const k of Object.keys(dicts[l])) if (!(k in dicts.vi)) errors.push(`[${l}] key thừa (không có trong vi): ${k}`)
}

// Quét code: t('a.b') / t("a.b") / labelKey: 'a.b' / roleKey: 'a.b'
const files = []
const walk = (dir) => readdirSync(dir).forEach((f) => {
  const p = join(dir, f)
  if (statSync(p).isDirectory()) walk(p)
  else if (/\.(jsx?|tsx?)$/.test(f)) files.push(p)
})
walk(root)
const used = new Set()
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/\bt\(\s*['"]([\w.]+)['"]/g)) used.add(m[1])
  for (const m of src.matchAll(/\b(?:labelKey|roleKey):\s*['"]([\w.]+)['"]/g)) used.add(m[1])
}
for (const k of used) if (!(k in dicts.vi)) errors.push(`code dùng key không tồn tại: ${k}`)

if (errors.length) {
  console.error(errors.join('\n'))
  console.error(`\n${errors.length} lỗi bản dịch`)
  process.exit(1)
}
console.log(`i18n OK: ${base.length} key x ${LANGS.length} ngôn ngữ, code dùng ${used.size} key tĩnh`)
