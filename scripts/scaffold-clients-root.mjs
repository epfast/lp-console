// Idempotent scaffold for the real clients root. Never overwrites anything.
// Usage: npm run scaffold   (respects LP_CLIENTS_ROOT from the shell; defaults ~/lp-clients)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const expand = (p) =>
  p === '~'
    ? os.homedir()
    : p.startsWith('~/') || p.startsWith('~\\')
      ? path.join(os.homedir(), p.slice(2))
      : p

const raw = process.env.LP_CLIENTS_ROOT?.trim()
const root = raw ? path.resolve(expand(raw)) : path.join(os.homedir(), 'lp-clients')

if (root.includes(path.join('lp-console', 'fixtures'))) {
  console.error('Refusing to scaffold into the in-repo fixture. Unset LP_CLIENTS_ROOT or point it at the real root.')
  process.exit(1)
}

const made = []
const ensureDir = (p) => {
  if (!fs.existsSync(p)) {
    fs.mkdirSync(p, { recursive: true })
    made.push(p)
  }
}
const ensureFile = (p, content) => {
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, content, 'utf8')
    made.push(p)
  }
}

ensureDir(root)
ensureFile(
  path.join(root, 'clients.json'),
  JSON.stringify(
    {
      clients: [],
      _notes:
        'tier: foundation | growth | authority. quarter_marker_month: 1, 2, or 3 to stagger quarterly audits. Shape per lp-skills/_templates/clients.example.json; client-onboarding appends entries.',
    },
    null,
    2,
  ) + '\n',
)
ensureDir(path.join(root, '_prospects'))
ensureDir(path.join(root, '_prospects', 'inbox'))
ensureFile(
  path.join(root, '_prospects', 'queue.json'),
  JSON.stringify(
    { queue: [], _notes: 'Shape per lp-skills/_templates/prospects-queue.example.json.' },
    null,
    2,
  ) + '\n',
)

if (made.length === 0) {
  console.log(`Nothing to do — ${root} is already scaffolded.`)
} else {
  console.log(`Scaffolded ${root}:`)
  for (const p of made) console.log('  created ' + p)
}
console.log(`
Next steps:
  1. Trust: run \`claude\` once inside ${root}, accept the trust dialog, exit.
  2. MCP:   register DataForSEO where headless runs can see it, e.g.
              cd ${root}
              claude mcp add --transport http DataForSEO https://mcp.dataforseo.com/http --header "Authorization: Basic <key>"
            (or --scope user to share it everywhere), then \`claude mcp list\` to confirm.
  3. Env:   put LP_CLIENTS_ROOT=~/lp-clients and LP_TODAY= in lp-console/.env.local.
  4. Check: npm run doctor
  5. First client: run the client-onboarding skill — it scaffolds the client folder and registry entry.`)
