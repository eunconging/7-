# 현정 오피스

개나리빛 조명과 초록 식물이 어우러진 따뜻한 서재 작업실 콘셉트의 개인 비서실 웹페이지입니다.
`현정님 전용 서재 작업실 · 까미 비서 대기 중`

- 접속 주소: https://rori0130.github.io/hyeonjeong-office/
- 정적 웹앱 (HTML + CSS + JavaScript, 빌드 없음)
- 모든 기록은 브라우저 `localStorage`에만 저장됩니다. 서버로 전송되는 데이터는 없습니다.

## 탭 구성

| 탭 | 내용 |
| --- | --- |
| 오피스 맵 | 아이소메트릭 그리너리 서재 일러스트에서 서재 데스크 / 회의실 / 작업실 / 라운지 선택, 방 상태와 오늘의 요약 |
| 콘텐츠 노트 | 연두리 콘텐츠 노트(Claude 아티팩트) 바로 열기 버튼과 오늘의 콘텐츠 메모 |
| 릴스 | 파일럿(테스트) 릴스 운영실: 시작 전 체크리스트, 오늘의 루틴(리서치→대본→제작→게시→분석→개선)과 클로드 명령 복사, 파일럿 기록(훅·조회수·유지율·이탈 초·공개 여부)과 분석 요청 문장 복사, 운영 꿀팁·방법 비교 |
| 회의실 | 까미와 주고받은 지시·대화 기록, 메시지를 작업실 할 일로 보내기 |
| 작업실 | 대기 / 진행 중 / 완료 보드, 할 일 추가·상태 변경·삭제 |
| 비서·메모 | 까미 상태(대기·작업·휴식), 빠른 메모, JSON 내보내기/불러오기·초기화 |

## 기록 보관

- 자동 저장: 입력할 때마다 `localStorage`의 `hyeonjeong-office:v1` 키에 저장
- 콘텐츠 메모: `localStorage`의 `hyeonjeong-office:content-note:v1` 키에 저장
- 파일럿 릴스: `localStorage`의 `hyeonjeong-office:reels:v1` 키에 저장 (내보내기 JSON의 `reels` 항목에 함께 담김)
- 백업: `비서·메모 → 기록 보관 → 내보내기 (JSON)`
- 복원: `불러오기`로 내보낸 JSON 선택 (기존 기록을 대체)
- 초기화: `처음으로` (확인 후 전체 삭제)

## 공개 페이지 주의사항

이 저장소는 GitHub Pages로 공개됩니다. 실제 전화번호, 주소, 계좌·예약번호, 이메일, 실명 전체 등
민감한 개인정보는 코드와 기록에 넣지 마세요. 브라우저 기록도 공개 페이지에 올리면 안 됩니다.

## 파일 구조

```
index.html
manifest.webmanifest
assets/
  css/style.css
  js/app.js
  img/
    office-map.webp   오피스 맵 일러스트 (136KB)
    office-map.jpg    WebP 미지원 브라우저용
    kami.svg          까미 마스코트
    icon-180.png      iOS 홈 화면 아이콘
    icon-192.png
    icon-512.png
```

## 수정 방법

1. GitHub에서 파일을 직접 고치거나 `git clone` 후 수정
2. `main` 브랜치에 푸시하면 1~2분 안에 Pages에 반영

디자인 토큰은 `assets/css/style.css` 상단 `:root`에 모여 있습니다.
