# 하루마음 harumind

오늘 가까운 감정을 고르고, 각자의 공간에서 잠시 머문 뒤 하루를 마감하는 웹앱입니다.

- 운영: https://harumind.kr/
- 소개: https://harumind.kr/about.html
- 개인정보: https://harumind.kr/privacy.html
- 스도쿠: https://sudoku.harumind.kr/
- 타이머: https://timer.harumind.kr/

## 2026-12-19 운영 전환

감정 선택 → 방 입장 → 머무름 → 오늘 닫기 → 같은 방에서 마감. 여섯 감정별 공간·자동 연출·소리를 제공하며 기존 42개 원문과 한국시간 요일/시간대 표현을 유지합니다. 소리는 기본 꺼짐이며 감정 선택이나 완료 기록을 저장하지 않습니다. 기존 Google Analytics 이용 통계와 안내를 유지합니다.

정적 진입점은 루트 index.html, 새 실행 자산은 experience-r06/입니다. 기존 공개 자산은 이전 HTML 캐시와 소개·정책 페이지 호환을 위해 유지합니다. 비공개 시안·내부 설계·이전 시안 파일은 운영 배포물에 포함하지 않습니다. 로컬 실행: python -m http.server 8000

## 복구

전환 전 운영 커밋: f9d14303798afe73f3a6d405e3c4c1b3c8525b3b
복구 기준 브랜치: backup/production-before-r06-20261219

문제 발생 시 전환 커밋을 revert하고 GitHub Pages 배포 성공을 확인합니다. 또는 복구 기준 브랜치의 트리로 새 복구 커밋을 만들어 main에 반영합니다. 기존 기록을 지우는 강제 푸시는 필요하지 않습니다.

## 라이선스

Three.js 및 Projector의 MIT 고지는 experience-r06/vendor/THREE-LICENSE.txt에 보존합니다. 여섯 환경음은 코드로 생성한 음원이며 외부 녹음 샘플을 사용하지 않았습니다.
