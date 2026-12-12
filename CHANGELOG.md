# Changelog

이 프로젝트의 변경 이력입니다. 버전은 [Semantic Versioning](https://semver.org/)을 따릅니다.

## [0.18.0] - 2026-12-12

### 변경
- convention 트랜잭션 규칙: 그 기술에서 가장 널리 쓰는 표준 방식으로 열고(예: Spring이면 `@Transactional`), Application Service 메서드 단위로 하나만 엶. 둘로 나눠야 하면 메서드 안에서 나누지 않고 클래스를 나눔
- S1을 "한 흐름에 트랜잭션이 둘 이상 필요하다"로. 흐름을 잡는 클래스(트랜잭션 없음)가 Service의 트랜잭션 메서드를 부름. 코드로 경계를 직접 여는 방식으로 한 클래스 안에서 나누던 길을 막음
- 백엔드 기본안 · 일반 틀 · convention 규칙 · README 반영

## [0.17.0] - 2026-12-12

### 추가
- design 03 `### API Endpoints` 맨 위에 엔드포인트 목록 표(`# | 그룹 | Method | Path | 요약 | 설명`). 어떤 엔드포인트가 있고 무엇을 위한 것인지 한눈에 봄. 요청 · 응답 예시는 그대로
- 틀, 형식 규칙의 03 구조, 예시(order · wishlist)에 반영

## [0.16.0] - 2026-12-11

### 변경
- 백엔드 기본안의 쪼개는 기준을 번호로 다시 정함. 원칙: 기본 틀로 시작, 기준 번호를 댈 수 있을 때만 쪼갬, 이유가 사라지면 되돌림, 표에 없는 이유는 사용자가 정함
  - Application Service: S1 트랜잭션 경계, S2 300줄(먼저 조회를 떼고, 명령만으로 넘치면 같은 데이터를 바꾸는 흐름끼리)
  - Entity: E1 한 줄의 단위가 다름, E2 만들어지거나 바뀌는 때가 다름. 업무 이름이 따로 있다는 것만으로는 만들지 않음
  - 저장할까 계산할까: 기본은 계산. C1 규칙이 들어간 돈, C2 나중에 바뀌는 데이터에서 센 값, C3 느림(근거와 함께)일 때 저장
  - Domain Service: D1 여러 Entity · 항목을 함께 봐야 판단됨. "같은 규칙을 세 번째"는 뺌(반복은 메서드로 모음)
  - VO: 업무에서 한 이름으로 부를 때 + VO1 떼면 뜻이 없음 · VO2 두 벌 이상 저장 · VO3 조건이 있고 만드는 곳이 둘 이상. 반복 · 비대 신호는 뺌
  - 1급 컬렉션: 업무에서 한 이름으로 부를 때 + FC1 조건이 있고 바꾸는 곳이 둘 이상. 읽기만 하는 목록은 아님
  - 인터페이스: 기본은 구현을 바로 부름(같은 프로젝트의 다른 도메인 포함). I1 바깥 시스템, I2 구현 미정
  - Repository는 Entity마다, 부모 없이 저장되지 않는 자식은 부모의 Repository로. Aggregate라는 말은 뺌
  - 쪼개지 않는 것에 "용어 ≠ 클래스", "넘겨주기만 하는 묶음은 record" 추가
- design 01: 구조 설명은 컴포넌트마다 업무 말로 한 줄, convention에 기준 번호가 있으면 `### 쪼갠 것` 표(이름 · 번호 · 이유). 02 · 03의 `나눈 기준:`은 번호로 씀
- implement: design에 없는 클래스를 기준 없이 만들지 않고, 구현 중 기준에 도달하면 멈추고 물음. sync: 쪼갠 이유가 사라졌으면 되돌릴지 물음
- 리뷰어: 번호의 조건이 실제로 해당하는지, 01 표와 02 · 03이 같은지 봄
- 용어 틀: "용어 ≠ 클래스" 안내

### 추가
- DES018(경고): convention에 기준 번호(`| **S1** |`)가 있을 때, `나눈 기준:`이나 01 `쪼갠 것` 표에 번호가 없거나 convention에 없는 번호를 씀, 또는 01에 `쪼갠 것` 표가 없음. 번호가 없는 convention(팀이 따로 쓴 것, 0.15.0 기본안)은 보지 않음

## [0.15.0] - 2026-12-10

### 추가
- convention이 없을 때 쓰는 백엔드 기본안 `templates/convention/architecture-backend.md`. 도메인마다 `interfaces` → `application`(Service 하나) → `domain`(Entity · Repository 인터페이스), 구현은 `infrastructure`
- 기본안의 원칙과 나누는 기준: 처음에는 합쳐 두고, 기준을 이름으로 댈 수 있을 때만 나눔
  - Application Service: 트랜잭션 경계가 다름, 한 화면에 안 들어옴(대략 300줄)
  - Domain Service: 여러 Entity를 함께 봐야 하는 규칙, 같은 규칙을 세 번째 씀
  - VO · 1급 컬렉션: 반복(세 번째) · 묶음(규칙을 검사하는 곳이 한 곳이 아니게 됨) · 비대(메서드 3개). 기준마다 이유와 예
  - 외부 연동: 인터페이스(쓰는 쪽) + 구현(`infrastructure`). inbound port · UseCase 인터페이스는 만들지 않음
  - 만들지 않는 것: 위임만 하는 Facade · Manager, 한 곳에서만 쓰는 Validator · Reader · Helper, 중간 결과 record, 진입점마다 만든 서비스
- design 02 · 03: convention에 나누는 기준이 있으면 기본 구성 밖에 따로 둔 컴포넌트 · VO · 1급 컬렉션 · Domain Service마다 `**나눈 기준:**`을 씀
- 리뷰어: 나눈 기준이 없거나 실제로 해당하지 않는 분리를 지적

### 변경
- 추천 아키텍처의 백엔드는 규모와 상관없이 백엔드 기본안(큰 프로젝트는 도메인 간 이벤트 · 모듈러 모놀리스 추가). 3 layer / DDD + 헥사고날 선택지는 쓰지 않음
- 예제 convention의 "컴포넌트는 바뀌는 이유 하나에 하나"를 "처음에 합쳐 두고 기준에 해당할 때만 따로 둠"으로 바꿈

## [0.14.0] - 2026-12-07

### 추가
- 완료 승인: `spec-mirror approve <이름> done`. 세 단계 승인 · 필수 태스크 완료 · 추적표 불일치 0건 · (기능 명세는) 명세 지도에 기능이 있어야 승인됨. `.spec-mirror.json`의 `done`에 승인 시각, Git 커밋, 세 단계 해시, 연결된 테스트 · 코드 파일 해시를 남김
- 코드 변경 감지: `spec-mirror drift [이름...] [--json]`. 완료 승인 뒤 연결된 파일이 바뀌거나 사라졌는지, 기능의 번호를 가진 파일이 새로 생겼는지, 명세가 바뀌었는지 보여 줌. 있으면 종료 코드 1 (CI 용)
- `next`의 `done` 행동과 `done` 상태(완료 승인됨 · 코드가 바뀜 · 명세가 바뀜). `status`에 완료 줄
- 훅: `R{N}-{M}` 주석 · 테스트 이름이 있는 소스 파일을 구현 태스크 밖에서 고치면 연결된 기준과 확인할 것(동작이 바뀌었는지 판단 → 바뀌었으면 멈추고 명세부터 고칠지 묻기)을 Claude에게 알림. 이번 편집으로 지운 번호도 알림. 편집은 막지 않음. 기능 이름이 없는 번호는 완료 승인 기록, 그다음 파일 경로로 기능을 좁힘
- 세션 시작 알림에 완료 승인 뒤 코드 · 명세가 바뀐 기능

### 변경
- sync: 완료 승인 뒤 바뀐 곳(drift)부터 보고, 코드만 바뀌었으면 의도된 변경인지 먼저 물음. 불일치 0건이면 사용자 완료 승인을 받고 명세 지도를 갱신(없으면 만듦)한 뒤 `approve <이름> done`
- 명세 지도는 adopt 때만이 아니라 기능 명세를 완료 승인할 때마다 갱신
- spec · bugfix · adopt · status 스킬이 `done` 행동을 안내. init이 CLAUDE.md에 넣는 안내에 완료 승인과 명세 밖 코드 편집 규칙 추가
- 세션 시작 알림은 완료 승인 기록이 없는 끝난 명세를 예전처럼 알리지 않음

## [0.13.0] - 2026-11-28

### 변경
- requirements 인수 조건을 세 묶음으로 나눔: `##### 요청` → `##### 비즈니스 흐름` → `##### 항상 지켜야 할 규칙`. `##### 처리 흐름`은 쓰지 않음 (REQ005 오류로 안내)
- `##### 요청`에는 **책임** 한 줄(`**책임:** <누가>는 <무엇을> 할 수 있다.` + `요청 정보`, 배치·이벤트는 `시점:`)과 **요청 유효값**(`**요청 유효값**` 아래 `- V1. **…**`)을 둠. 책임은 번호가 없고, 요청 유효값은 요청만 보고 알 수 있는 필수 값 · 형식 · 범위
- 비즈니스 흐름은 요청 유효값을 통과한 뒤 하는 일(저장된 값 · 상태 · 시간 · 외부 결과로 하는 확인, 변경, 외부 요청, 응답)만 실행 순서대로 씀. 🟠는 비즈니스 확인만 뜻함
- 색 범례 🟢를 `기능 (동작 · 응답)`으로 바꿈. 요청은 `##### 요청`의 책임이 맡음. 책임 · 요청 유효값에는 색을 붙이지 않음
- 요청 유효값의 식별자는 `V{M}`: 문서 참조 `N.VM`(예: `1.V2`), 테스트 이름 · 코드 주석 `R{N}-V{M}`. 유효값을 넣거나 빼도 비즈니스 흐름 번호가 밀리지 않음
- 검사기: `N.VM` 참조(REQ016 · REQ018 · design · tasks · 버그 명세 `명세:`), Prework `N.VM`, `R{N}-V{M}` 추적. 비즈니스 흐름 주석 순서 검사에서 요청 유효값은 뺌
- 예제(order · wishlist · confirm-recheck-mismatch)를 새 형식으로 옮기고 기준 번호 참조를 모두 고침. 예: order 6.21 → 6.19, `R1-2` → `R1-V1`
- 규칙 · 템플릿 · 스킬 · 리뷰어 · README를 새 형식에 맞춤

### 추가
- REQ022: 비즈니스 흐름이 있으면 책임이 하나 있어야 함, 요청 유효값 앞의 `**요청 유효값**` 줄, `##### 요청`에 번호 기준 금지 (오류), 책임 문장을 굵게 씀 (경고)

## [0.12.0] - 2026-11-14

### 제거
- design 01의 `### 따른 convention` 표와 `### 연동 관계` 섹션. design은 convention대로 쓰기만 하고, 어떤 convention을 따랐는지는 문서에 옮겨 적지 않음
- 버그 design의 Fix Implementation에 따른 convention 규칙을 적던 것
- 리뷰어의 `따른 convention` 표 확인 항목. convention을 지키는지는 계속 확인
- 예제 문서의 convention 출처 표시

### 변경
- design 01 `### 시스템 아키텍처`에 이 기능의 설계 결정(쓰는 것 · 쓰지 않는 것)을 씀
- 테스트 코드 식별자는 영어가 기본: 테스트 이름(`@DisplayName`, Kotlin 백틱 이름, `it` 문자열)과 given / when / then 주석, 에러 메시지만 한국어. 메서드 · 변수 · 테스트 지원 코드 · enum은 Glossary 영어 이름. convention에서 한글 식별자를 정하면 그것을 따름
- 규칙 · 예제의 테스트 코드와 테스트 지원 코드 표를 영어 식별자로 바꾸고 Java(`@DisplayName`) 예시 추가

## [0.11.0] - 2026-11-13

### 추가
- convention 문서를 파일 이름으로도 찾음: 프로젝트 어디서든 `convention.md`, `*-convention.md`(예: `project-convention.md`, `backend-convention.md`). 대소문자 무시, `ignoreDirs` · 숨김 폴더 제외
- 설정 `conventionFiles`(기본 `["convention.md", "*-convention.md"]`). `conventionDir` 폴더와 함께 읽고, 둘 중 하나만 쓰려면 `""` · `[]`
- 검사기 `convention` 명령이 폴더와 이름 패턴 양쪽 결과를 보여 줌(`--json`은 `{ dir, patterns, files }`)
- README: convention 두는 두 가지 방법, 설정 예시
- 용어는 convention이 우선: requirements의 Glossary는 convention 문서의 용어(한글 · 영문)를 가장 먼저 쓰고, 그다음 다른 명세 · 코드에서 찾음. 다르게 부르는 곳은 Open Questions
- design 시작 전에 convention에 없는 용어 · 다르게 쓴 용어를 표로 보여 주고 용어마다 추가 · 변경 · 그대로를 물음. 고른 것만 convention에 반영한 뒤 design을 씀 (spec · adopt)
- convention 용어 틀 `templates/convention/glossary.md`

## [0.10.0] - 2026-11-13

플러그인은 명세 작성과 명세 ↔ 테스트 ↔ 코드 추적에 집중하고, 아키텍처 · 코딩 규칙은 프로젝트 convention이 정합니다.

### 추가
- 프로젝트 convention (`rules/convention.md`): `docs/convention/`(설정 `conventionDir`으로 바꿀 수 있음)의 문서를 설계와 구현에서 가장 먼저 따름. 하위 폴더까지 모든 문서를 읽음
  - 있으면 고치지 않고 그대로 따름. 아키텍처를 추천하지 않음
  - 없으면 `init` · 첫 design · implement 때 프로젝트 종류(백엔드 · 프론트엔드 …)와 규모에 맞는 아키텍처를 추천하고(백엔드: 3 layer → 3 layer + 도메인 모델 → DDD + 헥사고날, 프론트엔드: 페이지 기준 → Feature-based → Feature-Sliced Design), 사용자가 고르면 초안을 확인받아 만듦. 기존 코드가 있으면 지금 구조가 첫 선택지. adopt는 추천 없이 지금 구조를 적음
  - design(기능 · 버그 · adopt)은 설계에 관한 규칙만 읽고 01 `### 따른 convention` 표에 남김. 구현(implement, sync의 수정, adopt의 도입 작업)은 전부 따름
  - 우선순위: spec-mirror 추적 규칙(테스트 이름 · given / when / then, `R{N}-{M}` 주석, 에러 메시지 원문) → convention → design → 프로젝트 문서 · 기존 코드
  - 구현 중 design이 convention과 다르면 멈추고 보고. 범위 밖 기존 코드의 위반은 고치지 않고 보고
- convention 틀 `templates/convention/`(architecture · coding · testing), 예제 프로젝트의 convention `examples/convention/`(architecture · coding · validation · testing)
- 검사기 `convention [--json]` 명령: convention 문서 목록. `init`이 만드는 설정에 `conventionDir` 포함
- README "팀 convention 따르기"

### 제거 (convention으로 넘김)
- 설계 규모(작음 · 보통 · 큼)와 DDD 도구 선택, 컴포넌트 나누기 조건. 01 `### 설계 규모` · `### 도메인 경계`, 03 `### Aggregates` 필수 섹션
- 검사 DES012(규모 값) · DES013(규모별 컴포넌트 수) · DES014(규모와 Aggregates) · DES015(Aggregates 참조)
- 이름 짓기 중 스타일 규칙(행위 메서드, 유스케이스 메서드, 접미사, 뜻이 흐린 이름). Glossary 영문 이름 · ENUM 값 · 03 용어 표는 남김
- 검증 위치(요청 검증은 진입점, 비즈니스 검증은 Service · 도메인)와 Spring Bean Validation 규칙
- 테스트 계층 고정 매핑(도메인 = 유닛, Application Service = 통합, Controller = E2E)과 거절을 예외 / 응답으로 확인하는 곳
- adopt의 "구조 개선 후보" 보고
- 리뷰어의 설계 규모 · 과하게 나눔 · 덜 나눔 · Aggregate 경계 · 검증 위치 항목

### 변경
- design 05: `기준 ↔ 테스트 계층` → `기준 ↔ 테스트`(테스트 종류는 convention), `에러 ↔ E2E 시나리오` → `에러 ↔ 응답 테스트`(에러마다 회원이 받는 응답을 확인하는 시나리오 하나 이상). 예전 제목도 검사기가 받음
- design 01: `### 따른 convention`(필수) · `### 연동 관계` · `### 구조 설명`, 03: `### Domain Models`(convention 구조대로), 04: `#### 1. 예외 처리 방식`
- design 규칙에 남은 플러그인 규칙: 기준 하나는 한 곳에서 판단, 확인 순서 = 처리 흐름 순서, 여러 위반이면 앞선 하나만 응답, 에러 메시지 원문, requirements에 없는 동작 금지
- tasks의 테스트 작성은 `<테스트 종류>: <시나리오>`로 씀
- 예제 order · wishlist · confirm-recheck-mismatch를 예제 convention을 따르는 형태로 정리

## [0.9.0] - 2026-11-13

### 변경
- 테스트를 BDD 시나리오로 씀: 테스트 하나 = 시나리오 하나(given / when / then, when은 하나). 이름은 `R{N}-{M} <상황>이면 <결과>다` 문장으로, 이름만 읽어도 상황과 결과를 알 수 있게 씀 (예: 6.17 "대조 결과가 맞으면" → `R6-17 결제사가 주문과 같은 내용으로 승인하면 결제가 완료된다`). requirements 기준 문장은 그대로 둠
- 테스트 이름과 given / when / then은 개발자가 아니어도 읽을 수 있게 도메인 용어로 정책을 씀. 응답 코드 · 에러 코드 · 영문 상태 값 · 호출 횟수 같은 현상은 쓰지 않고, 그 확인은 도메인 용어로 된 테스트 지원 코드(`거절된다`, `안내받는다`, `결제가_완료된다` …) 안에서 함. 확인 범위(메시지까지)는 그대로
- 테스트 계층: 기준은 그 판단을 하는 계층의 테스트가 맡음. 도메인 = 유닛, Application Service = 통합, Controller · API = E2E. 유닛 · 통합은 거절을 예외(종류 · 에러 코드 · 메시지)로, E2E는 응답 코드까지 확인. 에러 코드마다 응답 코드를 확인하는 E2E 시나리오가 하나 이상
- 경계값: 결과가 다르면 시나리오를 나누고(`a`, `b`), 결과가 같은 경계값 · 조건은 한 시나리오의 예시(파라미터 테스트, Gherkin 시나리오 개요)로 묶음. `경계:`의 값은 모두 예시에 들어감
- "인수 테스트"를 "테스트"로 바꿈: tasks의 `인수 테스트 작성` → `테스트 작성`(유닛 · 통합 · E2E 시나리오를 계층별로), adopt의 `빠진 인수 테스트 추가` → `빠진 테스트 추가`
- design 05 구성: 테스트 계층 · 기준 ↔ 테스트 계층(필수) · 에러 ↔ E2E 시나리오 · 테스트 지원 코드 · 테스트 기준 데이터 · 주요 테스트 시나리오(Given / When / Then)
- 버그 명세 테스트도 같은 BDD 형식과 계층을 따름. 응답 코드가 바뀌는 버그는 E2E 시나리오도 둠
- adopt: 기존 테스트 정리 때 이름을 BDD 형식으로 바꾸고 본문을 given / when / then으로 나누되, 검증 내용과 테스트가 있는 계층은 바꾸지 않음
- 추적 규칙 · design · tasks 규칙, 템플릿, spec · adopt · implement · init 안내, 리뷰어(테스트 계층, 에러 ↔ E2E, 시나리오 문장), README, 예제 order · wishlist · confirm-recheck-mismatch 반영

### 추가
- 검사 DES006: 05에 `기준 ↔ 테스트 계층`이 없으면 오류
- 검사 DES017: `기준 ↔ 테스트 계층` 표가 없는 기준을 참조하면 오류, 표에 없는 기준이 있으면 경고

## [0.8.0] - 2026-11-13

### 추가
- requirements "용어 정하기": 용어는 새로 짓기 전에 다른 명세의 Glossary, 코드의 엔티티 · enum, 기존 메시지에서 찾아 같은 개념이면 그 이름을 씀 (예: 코드에 `User`가 있으면 회원(Member)이 아니라 사용자(User)). 영문 표기는 코드 이름 그대로, 한글 용어는 현업에서 쓰는 비즈니스 말. 개발자 말(레코드, 플래그, 엔티티)은 쓰지 않음
- spec · adopt · bugfix 작성 안내에 용어 찾기 단계, 보고에 용어 출처. 작성 후 점검 · 리뷰어에 용어 항목
- design "검증 위치": 요청만 보고 알 수 있는 검증은 Controller에서 Bean Validation 표준 어노테이션(`@NotNull` · `@NotBlank` · `@NotEmpty` · `@Size` · `@Min` · `@Max` · `@Pattern` · `@Email` …)으로, 비즈니스 검증은 Application Service · Aggregate · Domain Service에서. 커스텀 제약은 표준으로 안 될 때만. 여러 위반이면 requirements 순서상 앞선 하나만 응답
- 04 템플릿 계층별 예외 처리를 요청 검증 / 비즈니스 검증으로 나눔. design · implement 안내와 리뷰어에 검증 위치 반영

### 변경
- design "이름 짓기": 기존 코드에 같은 개념의 이름이 있으면 그 이름. 관례 접미사 `…Request` · `…Response` · `…Command` · `…Result` · `…Query` 명시. design 본문도 비즈니스 용어로
- 예제 order: 요청 값 Value Object(`OrderRequestItems`, `IdempotencyKey`)를 없애고 Order Controller의 Bean Validation(`PlaceOrderRequest` 어노테이션, `@UniqueProductIds`, `OrderRequestValidationHandler`)으로 옮김. 페이지 요청 확인(4.2)도 Controller로

## [0.6.0] - 2026-11-12

### 변경
- requirements 색 범례 위치를 문서 맨 위(제목 아래)에서 `## Requirements` 바로 아래(첫 Requirement 앞)로 옮김. 아이콘이 처음 나오는 곳 가까이에서 뜻을 볼 수 있게 함
- 검사 REQ020: 새 위치에서 범례를 찾음. 맨 위에만 있으면 경고
- 규칙 · 템플릿 · 작성 안내 · README · 예제 order · wishlist 반영
- requirements를 한국어 틀로 바꿈: 요구사항 · 개요 · 용어 · 기능별 요구사항 · 요구사항 N · 사용자 이야기("<누가>는 <무엇을> 하고 싶다. <왜> 위해서다.") · 인수 조건 · 확인이 필요한 사항. 템플릿과 예제 order · wishlist를 한국어 틀로 다시 씀
- 영어 틀(Requirements Document · Introduction · User Story …)도 그대로 받음. 검사 REQ021(경고): 한 문서에 두 틀이 섞임
- 문장 규칙 14 "한국 사람이 읽기 편한 한국어": 번역체("~로 본다") 피하기, 한 문장에 하나, 현업에서 쓰는 말, 번호 참조는 문장 끝, 확인 사항은 질문으로. 작성 안내 · 리뷰어에 반영

## [0.5.0] - 2026-11-12

### 변경
- requirements: ⛔ `예외` 표시를 없애고, 처리 흐름의 모든 기준 앞에 색을 표시. 🟢 기능 흐름(요청 · 동작 · 응답) · 🟠 검증 · 🟣 외부 요청. 종류 글자는 쓰지 않고, 뜻은 문서 맨 위 범례 한 줄에 둠
- 분류 근거: Cockburn *Writing Effective Use Cases*의 단계 종류(상호작용 · 검증 · 내부 변경), `항상 지켜야 할 규칙`은 Design by Contract의 불변식
- 검사 REQ019를 오류로 바꿈: 처리 흐름 기준에 색 표시가 없음, 그 밖의 아이콘, 색 뒤에 종류 글자, `항상 지켜야 할 규칙`에 표시
- 예제 order 6.17의 굵은 문장에서 "결과를 응답한다"를 뺌 (응답은 세부 항목). 예제 order 4.4에 `응답: 200` 추가

### 추가
- 검사 REQ020(경고): 처리 흐름이 있는데 제목 아래에 색 범례 표가 없음

## [0.4.0] - 2026-11-11

### 추가
- requirements: 에러로 끝나는 기준 앞에 ⛔ `예외` 표시. 표시 없는 줄은 기능, ⛔ 줄은 예외로 한눈에 구분
- 검사 REQ019(경고): `에러:`가 있는데 표시가 없거나, 없는데 표시가 있음

### 변경
- 예제 order · wishlist requirements와 템플릿, README 예시에 표시 적용

## [0.3.0] - 2026-11-11

### 추가
- design 규칙 "이름 짓기": 도메인 개념은 Glossary 영문 표기, 상태 값은 Glossary `ENUM` 그대로, 상태 전이는 행위 메서드(`cancel`, `expire`), 유스케이스는 첫 기준의 동사, 뜻이 흐린 이름(`…Manager`, `process…`, `data`) 금지
- 검사 DES016(경고): Glossary 용어가 03 `도메인 용어 ↔ 코드` 표에 없음
- `trace`: Glossary 상태 값이 코드에 없으면 알림
- implement는 03 표대로 이름을 짓고, 표에 없는 도메인 개념은 멈춰서 보고. sync · 리뷰어에 이름 점검 항목

### 변경
- 예제 order: 용어 표에 빠진 Glossary 용어 추가, 주문 상태 전이를 `markPaid` · `markPaymentFailed` · `cancel` · `expire`로 나눔 (`changeOrderStatus` 제거)

## [0.2.0] - 2026-11-11

### 추가
- design을 DDD로 설계하되 기능 규모에 맞춰 적용: 01 `### 설계 규모`(작음 · 보통 · 큼, 신호 표) · `### 도메인 경계`, 02 `**역할:**`(DDD 구성 요소와 분리 조건), 03 `### Aggregates` · `### Value Objects`
- 규칙 `rules/feature/design-format.md`의 "설계 규모와 DDD": 규모 판단, 규모별로 쓰는 것, 여러 Aggregate가 함께 바뀔 때, 컴포넌트 분리 조건과 만들지 않는 것
- 검사 DES012(규모 값), DES013(규모 대비 컴포넌트 수, 경고), DES014(규모와 Aggregates 불일치, 경고), DES015(Aggregates의 기준 참조). DES006 필수 섹션에 설계 규모 · 도메인 경계 · Aggregates 추가
- 리뷰어 design 항목: 규모 판단, 과하게 나눔, 덜 나눔, Aggregate 경계. adopt · bugfix에서 규모를 다루는 방법
- 설계 규모 작음 예제 `examples/wishlist/` (상품 찜: 서비스 하나 + Repository, Aggregate 없음, 보통 칸 신호 둘은 국소 보강). 명세 지도 예제에 추가

### 변경
- 예제 `examples/order` design을 규모 "큼"으로 정리: `OrderRequestValidator`를 Value Object `OrderRequestItems` · `IdempotencyKey`로 바꿈

## [0.1.0] - 2026-10-25

첫 버전입니다. 공개 배포 전 개발 버전입니다.

### 추가
- 기능 명세: `requirements → design(목차 + 8개 파일) → tasks` 세 단계와 `/spec-mirror:spec`
- 버그 명세: `bugfix(현재 · 기대 · 유지할 동작) → design(원인 · 버그 조건 · Property) → tasks(탐색 테스트 → 보존 테스트 → 수정 → 명세 반영)` 세 단계와 `/spec-mirror:bugfix`
- `/spec-mirror:implement`, `sync`, `check`, `status`, `approve`, `init`
- 형식 검사기: REQ · DES · TSK(기능), BUG · BDS · BTK(버그) 규칙, 템플릿 자리표시자 검사
- 문서 해시 기반 단계 승인과 "승인 후 변경됨" · "앞 단계가 바뀜" 상태
- 훅: 단계 잠금(쓰기 전), 형식 검사(쓴 뒤), 진행 상황 알림(세션 시작)
- 추적: 기능 기준별 테스트 · 코드 주석, 코드에만 있는 번호, 처리 흐름 순서, 메시지 문구 / 버그 항목별 테스트
- `spec-reviewer` 에이전트 (기능 · 버그 명세 리뷰)
- 정답 예제 `examples/order/`, `examples/confirm-recheck-mismatch/`
- `/spec-mirror:adopt`: 기존 코드를 동작을 바꾸지 않고 기능 명세로 옮김 (분기 목록 ↔ 기준 대조, 지금 구조를 설명하는 design, 도입 작업 tasks). `scaffold --adopt`, adopt tasks 템플릿
- 명세 지도 `<specRoot>/README.md`: 기능 목록 · 순서 · 관련 기능. `spec-mirror map`, `scaffold map`, MAP 규칙, 예제 `examples/README.md`
- 기능 사이 참조 `<기능> N.M` 검사 (REQ018)
- 리뷰 방식: 모든 단계에서 첫 리뷰, 지적 직접 확인, 구조가 바뀐 경우에만 바뀐 부분 다시 리뷰, 승인 요청에 리뷰 결과 표
- requirements 규칙: "처리 흐름의 순서 정하기"(확인 순서 표, 같은 단계 안의 순서, 기존 코드와 다를 때)와 "코드로 옮기기 좋게 쓰기" — 작성 안내 · 리뷰 에이전트 · design 02 · bugfix 명세 반영 · 기준 번호가 바뀔 때의 추적 규칙에 반영
