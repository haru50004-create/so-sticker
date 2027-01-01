# Sổ sticker chi tiêu (스티커 용돈 기입장)

설치나 빌드 과정이 없는 웹앱. 폴더째로 웹 서버에 올리면 된다.

- `ma.js`: 캐릭터 그림과 대사. 모습이나 말을 바꿀 때 이 파일과 `girl/`, `voice/`만 고친다.
- `money.js`: 월급, 고정비, 하루 한도 계산. 시험: `node --test test/money.test.mjs`
- `words.js`: 화면 문구. 한국어와 베트남어를 나란히 둔다. 주소 뒤에 `?lang=ko`를 붙이면 한국어로 열리고 그대로 기억한다(`manifest-ko.webmanifest`는 한국어 설치용).
- `album.js`: 한 달 스티커를 이미지 한 장으로 그리기.
- `cut.js`: 사진에서 물건 오리기. `vendor/`는 MediaPipe tasks-vision 0.10.21과 magic_touch 모델(float32). 1.x 버전은 다른 모델 파일이 필요하다.
- `voice/`: Piper vi_VN-vivos-x_low 58번 목소리로 만든 시험용 음성. VIVOS 데이터 CC BY-NC-SA 4.0(비영리).
- `sw.js`: 인터넷 없이 열기. 그림, 목소리, 글꼴을 바꾸면 안의 번호를 올린다.
