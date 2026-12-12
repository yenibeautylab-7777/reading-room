# 온라인 독서실 · 3D 대열람실 (데모)

고딕풍 3D 열람실에서 캐릭터로 자리에 앉아 공부하고, 웹캠이 공부 상태(공부 중 / 졸음 / 폰 사용 / 자리 비움)를 자동으로 판정해 공부 시간을 기록하는 웹 데모입니다.

## 기능
- 3D 열람실 이동, 자리 앉기, 머리 위 연속 공부 시간 표시
- 웹캠 자동 판정 (MediaPipe Face Landmarker + Object Detector)
  - 영상은 브라우저 안에서만 분석하며 저장하거나 전송하지 않습니다.
- 랭킹 (카테고리, 일간/주간/월간, 카메라 인증 필터, 이상치 제외)
- 통계 분석 리포트, 플래너(타임테이블, 할 일), 설정(닉네임, D-day, 과목)

## 주의
- 다른 이용자는 시연용 가상 데이터입니다. 내 기록은 브라우저(localStorage)에만 저장됩니다.
- 카메라는 https 주소에서만 동작합니다 (GitHub Pages는 https).

## 실행
정적 파일만으로 동작합니다. 로컬에서는 `python3 -m http.server` 후 `http://localhost:8000` 으로 엽니다.

## 사용한 오픈소스
- three.js (MIT) — `vendor/THREE-LICENSE`
- MediaPipe Tasks Vision (Apache 2.0) — `vendor/MEDIAPIPE-LICENSE`
- 모델: face_landmarker.task, efficientdet_lite0.tflite (Google MediaPipe, Apache 2.0)
