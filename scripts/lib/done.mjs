// 완료 승인과 코드 변경 감지
//   complete  구현 · 명세 동기화가 끝난 명세를 사용자가 완료 승인한다. 그때의 명세 해시와 연결 파일 해시를 남긴다
//   drift     완료 승인 뒤 연결된 코드 · 테스트가 바뀌었는지, 새로 연결된 파일이 생겼는지 찾는다

import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { specDir, specType, listSpecs } from './config.mjs'
import { STATUS_LABEL, readState, stateFile, stagesOf, gate, progress, doneStatus, fileHash } from './state.mjs'
import { checkSpec } from './spec.mjs'
import { trace, traceProblems, linkedFiles, loadSources } from './trace.mjs'
import { checkMap, MAP_FILE } from './map.mjs'

function gitHead(root) {
  try {
    const r = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' })
    return r.status === 0 ? r.stdout.trim() : null
  } catch { return null }
}

/**
 * 완료 승인. 조건:
 * 1. 세 단계가 모두 승인 상태
 * 2. 필수 태스크를 모두 마침
 * 3. 추적표 불일치 0건 (trace 명령과 같은 기준)
 * 4. 기능 명세면 명세 지도에 이 기능이 있고 지도에 형식 오류가 없음
 */
export function complete(root, config, name, version) {
  const dir = specDir(root, config, name)
  const type = specType(dir)
  const fail = (message, errors) => ({ ok: false, message, errors })
  if (!type || type === 'conflict') return fail('명세가 없거나 기능·버그 명세가 섞여 있습니다.')
  const g = gate(root, config, name, 'implement')
  if (!g.ok) return fail(`${g.blocked[0].stage} 이(가) ${STATUS_LABEL[g.blocked[0].status]} 상태라 완료 승인할 수 없습니다.`)
  const { tasks } = checkSpec(root, config, name)
  const p = progress(tasks)
  if (p && p.required.done < p.required.total) return fail(`필수 태스크 ${p.required.done}/${p.required.total} — 모두 마친 뒤 완료 승인합니다.`)
  const t = trace(root, config, name)
  const problems = traceProblems(t)
  if (problems) return fail(`추적표 불일치가 ${problems}건 있습니다. /spec-mirror:sync ${name} 로 0건을 만든 뒤 완료 승인합니다.`)
  if (type === 'feature') {
    const mapFile = `${config.specRoot}/${MAP_FILE}`
    const { report, doc } = checkMap(root, config)
    if (!doc) return fail(`명세 지도(${mapFile})가 없습니다. spec-mirror scaffold map 으로 만들고 이 기능을 적은 뒤 완료 승인합니다.`)
    if (!doc.rows.some((r) => r.name === name)) return fail(`명세 지도(${mapFile})의 Features 표에 ${name} 이 없습니다. 추가한 뒤 완료 승인합니다.`)
    if (report.errors.length) return fail(`명세 지도(${mapFile})에 형식 오류가 ${report.errors.length}건 있습니다. 고친 뒤 완료 승인합니다.`, report.errors)
  }
  const files = Object.fromEntries(linkedFiles(t).map((f) => [f, fileHash(path.join(root, f))]))
  const state = readState(dir)
  state.done = {
    approvedAt: new Date().toISOString(),
    version,
    commit: gitHead(root),
    basedOn: Object.fromEntries(stagesOf(type).map((s) => [s, state[s]?.hash])),
    files,
  }
  fs.writeFileSync(stateFile(dir), JSON.stringify(state, null, 2) + '\n')
  return { ok: true, approvedAt: state.done.approvedAt, files: Object.keys(files).length, message: `${name}: 완료 승인 — 연결된 파일 ${Object.keys(files).length}개를 기준으로 이후 코드 변경을 감지합니다.` }
}

/**
 * 완료 승인한 명세마다 코드 변경을 찾는다.
 * → [{ name, type, status: none|synced|drift|stale, approvedAt, changed, removed, added, problems }]
 */
export function drift(root, config, names = listSpecs(root, config)) {
  let sources = null
  return names.map((name) => {
    const dir = specDir(root, config, name)
    const type = specType(dir)
    if (!type || type === 'conflict') return { name, type, status: 'none', changed: [], removed: [], added: [], problems: 0 }
    const state = readState(dir)
    const d = doneStatus(root, dir, type, state)
    const row = { name, type, changed: [], removed: [], added: [], problems: 0, ...d }
    if (d.status === 'none' || d.status === 'stale') return row
    sources ??= loadSources(root, config)
    const t = trace(root, config, name, sources)
    const known = new Set(Object.keys(state.done.files || {}))
    row.added = linkedFiles(t).filter((f) => !known.has(f))
    row.problems = traceProblems(t)
    if (row.status === 'synced' && row.added.length) row.status = 'drift'
    return row
  })
}
