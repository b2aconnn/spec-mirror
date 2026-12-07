// Claude Code 훅
//   pre     PreToolUse(Write|Edit|MultiEdit)  — 단계 잠금. 앞 단계 승인 전에는 다음 단계 문서를 쓰지 못한다
//   post    PostToolUse(Write|Edit|MultiEdit) — 형식 검사. 오류가 있으면 그 자리에서 고치게 한다
//           명세 기준(R{N}-{M})과 연결된 코드를 구현 태스크 밖에서 고치면 명세부터 확인하라고 알린다
//   session SessionStart                      — 진행 중인 명세와 다음 할 일, 완료 승인 뒤 바뀐 코드를 알린다

import path from 'node:path'
import { findProjectRoot, loadConfig, hasConfig, specDir, specType, listSpecs, SPEC_TYPES } from './config.mjs'
import { rel, readText, normalizeTitle } from './util.mjs'
import { checkSpec, featureLoader } from './spec.mjs'
import { findTokens } from './trace.mjs'
import { refExists, critKey } from './refs.mjs'
import { gate, next, readState, STATUS_LABEL } from './state.mjs'
import { checkMap, MAP_FILE } from './map.mjs'

async function readPayload() {
  let input = ''
  for await (const chunk of process.stdin) input += chunk
  try { return JSON.parse(input || '{}') } catch { return null }
}

/** 편집 대상이 명세 문서인지: → { root, config, name, stage, file, abs } 또는 null */
export function classify(payload) {
  const filePath = payload?.tool_input?.file_path || payload?.tool_input?.path
  if (!filePath) return null
  const cwd = payload.cwd || process.cwd()
  const abs = path.resolve(cwd, filePath)
  const root = findProjectRoot(path.dirname(abs))
  let config
  try { config = loadConfig(root) } catch { return null }
  const relPath = path.relative(path.join(root, config.specRoot), abs)
  if (!relPath || relPath.startsWith('..') || path.isAbsolute(relPath)) return null
  if (relPath === MAP_FILE) return { root, config, name: null, stage: 'map', rest: MAP_FILE, abs, file: rel(root, abs) }
  const parts = relPath.split(path.sep)
  const [name, ...restParts] = parts
  const rest = restParts.join('/')
  let stage = null
  if (rest === 'requirements.md') stage = 'requirements'
  else if (rest === 'bugfix.md') stage = 'bugfix'
  else if (rest === 'design.md' || /^design\/[^/]+\.md$/.test(rest)) stage = 'design'
  else if (rest === 'tasks.md') stage = 'tasks'
  else if (rest === '.spec-mirror.json') stage = 'state'
  if (!name || !stage) return null
  return { root, config, name, stage, rest, abs, file: rel(root, abs) }
}

const deny = (reason) => {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `[spec-mirror] ${reason}` } }))
  return 0
}

export async function preHook() {
  const c = classify(await readPayload())
  if (!c) return 0
  const { root, config, name, stage, rest } = c
  if (stage === 'map') return 0
  if (stage === 'state') return deny('승인 기록(.spec-mirror.json)은 직접 고치지 않습니다. 승인은 사용자가 /spec-mirror:approve 로 합니다.')
  if (config.stageGate === false) return 0
  const type = specType(specDir(root, config, name))

  if (stage === 'requirements' && type === 'bugfix') return deny(`${name} 은(는) 버그 명세입니다. 기능 명세(requirements.md)는 다른 폴더에 씁니다.`)
  if (stage === 'bugfix' && type === 'feature') return deny(`${name} 은(는) 기능 명세입니다. 버그 명세(bugfix.md)는 /spec-mirror:bugfix <버그 이름> 으로 새 폴더에 씁니다.`)
  if (stage === 'requirements' || stage === 'bugfix') return 0

  if (!type) return deny(`${name} 에 requirements.md(기능) 또는 bugfix.md(버그)가 아직 없습니다. 첫 단계 문서부터 씁니다.`)
  if (type === 'bugfix' && stage === 'design' && rest !== 'design.md') return deny('버그 명세의 design 은 design.md 한 파일입니다. design/ 폴더를 만들지 않습니다.')
  const g = gate(root, config, name, stage)
  if (g.ok) return 0
  const lines = g.blocked.map((b) => `${b.stage}: ${STATUS_LABEL[b.status]}`).join(', ')
  return deny(`${name} 의 ${stage} 단계 문서는 앞 단계가 승인된 뒤에 씁니다. (${lines}) 앞 단계 문서를 사용자에게 보여 주고 승인을 받으세요. 사용자가 분명하게 승인하면 approve 명령으로 기록합니다.`)
}

export async function postHook() {
  const payload = await readPayload()
  const c = classify(payload)
  if (!c) {
    const notice = codeNotice(payload)
    if (notice) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: notice } }))
    return 0
  }
  if (c.stage === 'state') return 0
  if (c.stage === 'map') {
    const { report } = checkMap(c.root, c.config)
    const errors = report.errors
    const fmtMap = (i) => `- ${i.rule} ${i.file}:${i.line} ${i.message}`
    if (errors.length && !errors.some((i) => i.rule === 'MAP000')) {
      process.stderr.write(`[spec-mirror] ${c.file} 형식 오류 ${errors.length}건 — 규칙에 맞게 고치세요.\n${errors.slice(0, 25).map(fmtMap).join('\n')}\n`)
      return 2
    }
    const notes = [...errors, ...report.warnings]
    if (notes.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `[spec-mirror] ${c.file} 확인할 것 ${notes.length}건:\n${notes.slice(0, 25).map(fmtMap).join('\n')}` } }))
    return 0
  }
  const { root, config, name, file } = c
  const dir = specDir(root, config, name)
  const type = specType(dir)
  if (!type) return 0
  const { report } = checkSpec(root, config, name, { draft: true })
  const mine = report.issues.filter((i) => i.file === file && i.severity !== 'info')
  const errors = mine.filter((i) => i.severity === 'error')
  const warnings = mine.filter((i) => i.severity === 'warning')
  const others = report.errors.filter((i) => i.file !== file)
  const fmt = (i) => `- ${i.rule} ${i.file}:${i.line} ${i.message}`
  const limit = (list) => list.slice(0, 25).map(fmt).join('\n') + (list.length > 25 ? `\n- ... 외 ${list.length - 25}건 (/spec-mirror:check ${name})` : '')

  const notes = []
  const placeholders = errors.filter((i) => /000$/.test(i.rule))
  if (placeholders.length) {
    // 템플릿을 채우는 중: 막지 않고 남은 일만 알린다. 자리표시자를 다 채우면 그때부터 오류가 수정을 막는다
    notes.push(`[spec-mirror] ${file} 작성 중 — 자리표시자 ${placeholders.length}개가 남았습니다. 다 채운 뒤 아래 형식 오류도 0건이어야 합니다.\n${limit(errors)}`)
  } else if (errors.length) {
    process.stderr.write(`[spec-mirror] ${file} 형식 오류 ${errors.length}건 — 규칙에 맞게 고치세요.\n${limit(errors)}\n`)
    return 2
  }
  if (warnings.length) notes.push(`[spec-mirror] ${file} 경고 ${warnings.length}건:\n${limit(warnings)}`)
  if (others.length) notes.push(`[spec-mirror] 같은 명세의 다른 문서에 오류 ${others.length}건 (이번 수정과 관련 있는지 확인):\n${limit(others)}`)
  if (notes.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: notes.join('\n\n') } }))
  return 0
}

const TOKEN_RE = /\bR(\d+)-(V?\d+)[a-z]?\b/g
const tokenIds = (text) => new Set([...(text || '').matchAll(TOKEN_RE)].map((m) => `${m[1]}.${m[2]}`))

/**
 * 명세 밖 소스 파일을 고쳤을 때: 그 파일의 R{N}-{M} 주석 · 테스트 이름이 가리키는 기능 기준을 찾아,
 * 구현 태스크 진행 중이 아니면 "동작이 바뀌었는지 판단하고, 바뀌었으면 명세부터 물어보라"는 안내를 돌려준다.
 * 이번 편집으로 지운 번호(Edit 의 old_string 에만 있는 번호)도 함께 알린다.
 */
export function codeNotice(payload) {
  const input = payload?.tool_input || {}
  const filePath = input.file_path || input.path
  if (!filePath) return null
  const abs = path.resolve(payload.cwd || process.cwd(), filePath)
  const root = findProjectRoot(path.dirname(abs))
  if (!hasConfig(root)) return null
  let config
  try { config = loadConfig(root) } catch { return null }
  const relPath = rel(root, abs)
  if (relPath.startsWith('..') || path.isAbsolute(relPath)) return null
  if (relPath === config.specRoot || relPath.startsWith(`${config.specRoot}/`)) return null
  if (!config.sourceExtensions.includes(relPath.split('.').pop())) return null
  if (relPath.split('/').some((p) => config.ignoreDirs.includes(p))) return null

  let text = ''
  try { text = readText(abs) } catch { /* 지운 파일 */ }
  const isTest = config.testPathPatterns.some((re) => new RegExp(re).test(relPath))
  const tokens = findTokens([{ relPath, isTest, text, lines: text.split('\n') }], 'R').filter((t) => t.isTest || t.isComment)
  const present = tokens.map((t) => `${t.n}.${t.k}`)
  const edits = Array.isArray(input.edits) ? input.edits : [input]
  // 고친 자리: 새 내용 안의 번호와, 그 바로 위의 가장 가까운 번호(그 분기의 주석). Write 는 파일 전체
  const near = new Set()
  for (const e of edits) {
    if (!e.new_string) continue
    const at = text.indexOf(e.new_string)
    if (at < 0) continue
    const start = text.slice(0, at).split('\n').length
    const end = start + e.new_string.split('\n').length - 1
    tokens.filter((t) => t.line >= start && t.line <= end).forEach((t) => near.add(`${t.n}.${t.k}`))
    const above = tokens.filter((t) => t.line < start).pop()
    if (above) near.add(`${above.n}.${above.k}`)
  }
  const removed = new Set()
  for (const e of edits) {
    const after = tokenIds(e.new_string)
    for (const id of tokenIds(e.old_string)) if (!after.has(id) && !present.includes(id)) removed.add(id)
  }
  const ids = [...new Set([...present, ...removed])]
  if (ids.length === 0) return null

  const specs = listSpecs(root, config)
  const load = featureLoader(root, config)
  const nexts = new Map()
  const nx = (name) => nexts.get(name) || nexts.set(name, next(root, config, name)).get(name)
  let links = []
  for (const name of specs) {
    if (specType(specDir(root, config, name)) !== 'feature') continue
    const req = load(name)
    if (!req) continue
    for (const id of ids) {
      const [n, k] = id.split('.')
      if (!refExists(req, Number(n), critKey(k))) continue
      const crit = req.requirements[Number(n) - 1].criteria.find((c) => String(c.number) === k)
      links.push({ name, id: `R${n}-${k}`, removed: removed.has(id), near: near.size === 0 || near.has(id), rule: crit.rule ? normalizeTitle(crit.rule) : crit.text })
    }
  }
  if (links.length === 0) return null
  // R{N}-{M} 번호에는 기능 이름이 없어 여러 기능에 같은 번호가 있을 수 있다.
  // 완료 승인 때 이 파일과 연결된 기능, 없으면 경로에 이름이 들어 있는 기능으로 좁힌다.
  const candidates = [...new Set(links.map((l) => l.name))]
  const owners = candidates.filter((f) => Object.hasOwn(readState(specDir(root, config, f)).done?.files || {}, relPath))
  const byPath = candidates.filter((f) => relPath.split(/[/._-]/).includes(f) || relPath.includes(`/${f}/`))
  const narrowed = owners.length ? owners : byPath
  if (narrowed.length) links = links.filter((l) => narrowed.includes(l.name))
  // 구현 태스크를 진행 중인 명세(연결된 기능, 또는 버그 명세)가 있으면 그 작업의 일부로 보고 알리지 않는다
  const features = [...new Set(links.map((l) => l.name))]
  if (features.some((f) => nx(f).action === 'implement')) return null
  if (specs.some((n) => specType(specDir(root, config, n)) === 'bugfix' && nx(n).action === 'implement')) return null

  const focus = links.filter((l) => l.removed || l.near).sort((a, b) => Number(b.removed) - Number(a.removed))
  const others = links.length - focus.length
  const shown = focus.slice(0, 15).map((l) => `- ${l.name} ${l.id} ${l.rule}${l.removed ? '  ← 이번 수정으로 이 번호를 지움' : ''}`)
  if (focus.length > 15) shown.push(`- ... 외 ${focus.length - 15}개`)
  if (others) shown.push(`(이 파일에 연결된 다른 기준 ${others}개: spec-mirror trace ${features[0]})`)
  return [
    `[spec-mirror] ${relPath} 은(는) 명세 기준과 연결된 코드입니다. 진행 중인 구현 태스크 밖의 수정입니다.${near.size ? ' 고친 자리의 기준:' : ''}`,
    ...shown,
    '',
    '확인할 것:',
    '1. 이번 수정이 동작(확인 · 거절 · 상태 변경 · 외부 요청 · 응답 · 메시지 · 순서)을 바꾸는지 판단합니다.',
    '2. 바꾸지 않으면(이름 바꾸기, 정리, 포맷) 그대로 계속합니다.',
    `3. 바꾸면 더 고치지 말고 사용자에게 알립니다. 어느 기준이 어떻게 달라지는지 말하고, 명세부터 고칠지 묻습니다(기능 변경은 /spec-mirror:spec ${features[0]}, 버그면 /spec-mirror:bugfix <버그 이름>). 명세는 사용자 승인 없이 고치지 않습니다.`,
    '지금 /spec-mirror:sync 로 이 기능을 맞추는 중이면 이 알림은 무시합니다.',
  ].join('\n')
}

export async function sessionHook() {
  const payload = await readPayload()
  const root = findProjectRoot(payload?.cwd || process.cwd())
  if (!hasConfig(root)) return 0
  let config
  try { config = loadConfig(root) } catch { return 0 }
  const lines = []
  for (const name of listSpecs(root, config)) {
    const n = next(root, config, name)
    if (n.action === 'done') continue
    // 완료 승인 기록이 없는, 이미 끝난 명세는 알리지 않는다 (이 기능 전에 끝낸 명세)
    if (n.action === 'sync' && n.done?.status === 'none' && n.progress && n.progress.required.done === n.progress.required.total) continue
    const kind = `${SPEC_TYPES[n.type]?.label || '?'}${n.mode === 'adopt' ? ' · 기존 코드' : ''}`
    const prog = n.progress ? ` · 필수 태스크 ${n.progress.required.done}/${n.progress.required.total}` : ''
    lines.push(`- ${name} (${kind})${prog}: ${n.message}`)
    if (lines.length >= 10) break
  }
  if (lines.length === 0) return 0
  const text = `[spec-mirror] 진행 중인 명세 (${config.specRoot}/)\n${lines.join('\n')}\n이어서 하려면 /spec-mirror:spec <이름>, /spec-mirror:bugfix <이름>, /spec-mirror:adopt <이름> (기존 코드), 상태는 /spec-mirror:status`
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } }))
  return 0
}
