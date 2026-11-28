// 기준 참조 (N.M, 요청 유효값은 N.VM)

/** 기준 번호 문자열 → 비교용 값. "3" → 3, "V2" → "V2" */
export const critKey = (s) => (/^V\d+$/.test(String(s)) ? String(s) : Number(s))

/** "1.2, 1.3", "1.1 ~ 1.17", "6.1~6.25", "1.V1 ~ 1.V3" 를 [N, M, 원문] 목록으로 펼친다. M 은 숫자 또는 "V1" */
export function expandRefs(text) {
  const refs = []
  const re = /(\d+)\.(V?)(\d+)(?:\s*~\s*(\d+)\.(V?)(\d+))?/g
  let m
  while ((m = re.exec(text))) {
    const n = Number(m[1])
    const v = m[2]
    const a = Number(m[3])
    const key = (pre, x) => (pre ? `V${x}` : x)
    if (m[4]) {
      const n2 = Number(m[4])
      const b = Number(m[6])
      if (n2 === n && m[5] === v && b >= a) for (let k = a; k <= b; k++) refs.push([n, key(v, k), m[0]])
      else refs.push([n, key(v, a), m[0]], [n2, key(m[5], b), m[0]])
    } else refs.push([n, key(v, a), m[0]])
  }
  return refs
}

/**
 * doc.requirements = [{ number, criteria: [{ number }] }] 형태면 무엇이든 받는다.
 * requirements.md 는 Requirement N / 기준 M(요청 유효값은 "V1"), bugfix.md 는 1·2·3 묶음 / 항목 M 이다.
 */
export function refExists(doc, n, m) {
  const r = doc?.requirements.find((x) => x.number === n)
  return Boolean(r && r.criteria.some((c) => String(c.number) === String(m)))
}

export function allRefs(doc) {
  return doc.requirements.flatMap((r) => r.criteria.map((c) => `${r.number}.${c.number}`))
}
