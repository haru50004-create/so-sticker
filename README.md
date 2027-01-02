# Sổ sticker chi tiêu (스티커 용돈 기입장)

설치나 빌드 과정이 없는 웹앱. 폴더째로 웹 서버에 올리면 된다.

- `ma.js`: 캐릭터 그림과 대사. 모습이나 말을 바꿀 때 이 파일과 `girl/`, `voice/`만 고친다.
- `money.js`: 월급, 고정비, 하루 한도 계산. 시험: `node --test test/money.test.mjs`
- `words.js`: 화면 문구. 한국어와 베트남어를 나란히 둔다. 주소 뒤에 `?lang=ko`를 붙이면 한국어로 열리고 그대로 기억한다(`manifest-ko.webmanifest`는 한국어 설치용).
- `album.js`: 한 달 스티커를 이미지 한 장으로 그리기.
- `cut.js`: 사진에서 물건 오리기. `vendor/`는 MediaPipe tasks-vision 0.10.21과 magic_touch 모델(float32). 1.x 버전은 다른 모델 파일이 필요하다.
- `voice/vi/`, `voice/ko/`: AI로 만든 언니 목소리. 베트남어는 VieNeu-TTS v3 Turbo(Apache-2.0)의 남부 여성 기본 목소리 Mỹ Duyên, 한국어는 Supertonic 3(OpenRAIL-M)의 기본 목소리 F2. 앱 설정에 AI 음성이라고 적어 둬야 한다.
- `diary.js`: 다이어리 글꼴, 테이프, 도장, 저녁 시간 규칙. `sfx.js`: 직접 만든 종이 소리.
- 다이어리 글은 IndexedDB `meta`에 `d:날짜`로 저장한다. 데이터베이스 번호를 올리지 않아서 예전 버전으로 되돌려도 열린다.
- `sw.js`: 인터넷 없이 열기. 그림, 목소리, 글꼴을 바꾸면 안의 번호를 올린다.
- `months.js`: 이달 통계, 지난달·작년 비교, 모은 돈, 5년 페이지 날짜 계산.
- 잠금은 숫자 네 개로 화면만 막는다. 기록을 암호화하지 않고, 백업 파일에도 잠금을 넣지 않는다.
- `swipe.js`: 손으로 밀어 넘기기(왼쪽으로 밀면 다음)와 아래에서 올라온 창을 내려서 닫기. 저장하는 기록은 바꾸지 않는다.
