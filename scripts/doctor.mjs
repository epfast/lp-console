// Read-only environment check for the LP Console run engine.
// Usage: npm run doctor
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// -- minimal .env loading (matching Next's precedence for the vars we use):
//    .env.development first, .env.local wins; shell env wins over both.
function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(line.trim())
    if (m) out[m[1]] = m[2]
  }
  return out
}
const fileEnv = { ...loadEnvFile('.env.development'), ...loadEnvFile('.env.local') }
const env = (name) => {
  const v = process.env[name] ?? fileEnv[name]
  const t = typeof v === 'string' ? v.trim() : ''
  return t === '' ? undefined : t
}

const expand = (p) =>
  p === '~'
    ? os.homedir()
    : p.startsWith('~/') || p.startsWith('~\\')
      ? path.join(os.homedir(), p.slice(2))
      : p

const results = []
const check = (name, ok, detail) => results.push({ name, ok, detail })

// 1 — clients root + registry
const rootRaw = env('LP_CLIENTS_ROOT')
const root = rootRaw ? path.resolve(expand(rootRaw)) : path.join(os.homedir(), 'lp-clients')
const fixtureMode = root.includes(path.join('lp-console', 'fixtures'))
if (!fs.existsSync(root)) {
  check('clients root', false, `${root} missing — run npm run scaffold`)
} else {
  try {
    const reg = JSON.parse(fs.readFileSync(path.join(root, 'clients.json'), 'utf8'))
    const n = Array.isArray(reg.clients) ? reg.clients.length : 0
    check('clients root', true, `${root}${fixtureMode ? ' (FIXTURE)' : ''} — ${n} client(s)`)
  } catch (e) {
    check('clients root', false, `clients.json unreadable: ${e.message}`)
  }
}

// 2 — claude binary
let bin = env('LP_CLAUDE_BIN')
let viaCmd = false
if (!bin) {
  try {
    const cmd = process.platform === 'win32' ? 'where.exe' : 'which'
    const found = execFileSync(cmd, ['claude'], { encoding: 'utf8' })
      .split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    bin = found.find((r) => r.toLowerCase().endsWith('.exe'))
    if (!bin) {
      for (const r of found) {
        const exe = path.join(path.dirname(r), 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')
        if (fs.existsSync(exe)) { bin = exe; break }
      }
    }
    if (!bin) {
      bin = found.find((r) => r.toLowerCase().endsWith('.cmd'))
      viaCmd = Boolean(bin)
    }
    if (!bin && process.platform !== 'win32') bin = found[0]
  } catch { /* handled below */ }
}
if (!bin || !fs.existsSync(bin)) {
  check('claude binary', false, 'not resolvable — install claude or set LP_CLAUDE_BIN')
} else {
  try {
    const version = viaCmd
      ? execFileSync('cmd.exe', ['/d', '/s', '/c', bin, '--version'], { encoding: 'utf8' }).trim()
      : execFileSync(bin, ['--version'], { encoding: 'utf8' }).trim()
    check('claude binary', true, `${bin} — ${version}`)
  } catch (e) {
    check('claude binary', false, `${bin} failed --version: ${e.message}`)
  }
}

// 3 — MCP visibility from the clients root
const wantName = env('LP_MCP_SERVER_NAME') ?? 'DataForSEO'
if (bin && fs.existsSync(root)) {
  try {
    const listing = viaCmd
      ? execFileSync('cmd.exe', ['/d', '/s', '/c', bin, 'mcp', 'list'], { cwd: root, encoding: 'utf8', timeout: 60000 })
      : execFileSync(bin, ['mcp', 'list'], { cwd: root, encoding: 'utf8', timeout: 60000 })
    const line = listing.split(/\r?\n/).find((l) => l.toLowerCase().includes('dataforseo'))
    if (line) {
      const detected = line.split(':')[0].trim()
      // MCP tool prefixes sanitize non-alphanumerics to underscores
      const sanitized = detected.replace(/[^a-zA-Z0-9_-]+/g, '_')
      const match = sanitized === wantName
      check(
        'DataForSEO MCP (from clients root)',
        true,
        `detected "${detected}"${match ? '' : ` — set LP_MCP_SERVER_NAME=${sanitized} (allowlists are built as mcp__${wantName}__* right now)`}`,
      )
    } else {
      check(
        'DataForSEO MCP (from clients root)',
        false,
        `claude mcp list (cwd ${root}) shows no dataforseo server — register it there or user-scope (see README setup)`,
      )
    }
  } catch (e) {
    check('DataForSEO MCP (from clients root)', false, `claude mcp list failed: ${String(e.message).slice(0, 120)}`)
  }
} else {
  check('DataForSEO MCP (from clients root)', false, 'skipped — needs claude binary and clients root')
}

// 4 — installed skills
const skillsDir = path.join(os.homedir(), '.claude', 'skills')
const needSkills = ['client-website-month', 'monthly-client-report', 'client-onboarding', 'review-response-writer']
const missingSkills = needSkills.filter((s) => !fs.existsSync(path.join(skillsDir, s, 'SKILL.md')))
check(
  'installed skills',
  missingSkills.length === 0,
  missingSkills.length === 0
    ? `${needSkills.length} core skills present in ~/.claude/skills`
    : `missing: ${missingSkills.join(', ')} — run lp-skills/install.ps1`,
)

// 5 — lp-skills repo + data contract
const skillsRootRaw = env('LP_SKILLS_ROOT')
const skillsRoot = skillsRootRaw ? path.resolve(expand(skillsRootRaw)) : path.resolve('..', 'lp-skills')
const contract = path.join(skillsRoot, '_shared', 'references', 'data-contract.md')
check(
  'data contract',
  fs.existsSync(contract),
  fs.existsSync(contract) ? contract : `${contract} missing — set LP_SKILLS_ROOT or clone lp-skills`,
)

// report
let allOk = true
console.log('')
for (const r of results) {
  console.log(` ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}`)
  console.log(`       ${r.detail}`)
  if (!r.ok) allOk = false
}
console.log('')
console.log(allOk ? 'All checks passed — run buttons are safe to use.' : 'Fix the FAILs above before using run buttons (copy-prompt actions work regardless).')
process.exit(allOk ? 0 : 1)
