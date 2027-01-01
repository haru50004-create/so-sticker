// The character: pictures, words and voice files. A pretty, friendly older sister (chị / 언니) who talks to her "em".
// Everything about her is in this one file.
//
// To change the look: replace the pictures in girl/ (or point a face to another file).
// To change a sentence: edit it here. Its voice files are voice/vi/<situation>-<number>.mp3 and voice/ko/...,
//   so record or generate that file again, or remove the number from VOICED.
// {r} = money left today, {o} = money over the limit, {c} = category name.

export const FACES = {
  normal: 'girl/wink.webp',
  cheer: 'girl/cheer.webp',
  worried: 'girl/worried.webp',
  angry: 'girl/angry.webp',
  cry: 'girl/cry.webp',
  proud: 'girl/flowers.webp',
  eat: 'girl/eat.webp',
  sleepy: 'girl/yawn.webp',
};

// Spoken lines. The Vietnamese is a draft in Mekong Delta speech that no native speaker has checked yet.
export const SPOKEN = {
  first: { face: 'normal', lines: [
    ['Ghi liền luôn hả? Giỏi ghê em ơi!', '벌써 적었어? 진짜 잘했다!'],
    ['Vậy mới đúng nè! Xài gì cũng ghi lại nghen em.', '좋아, 이렇게 바로바로 적는 거야!'],
    ['Chị thấy rồi nghen. Em làm tốt lắm!', '언니가 봤어. 잘하고 있네!'],
  ] },
  half: { face: 'cheer', lines: [
    ['Hơn nửa rồi đó em, món sau nghĩ kỹ chút nghen.', '벌써 반 넘게 썼네. 다음 건 조금만 고민해 보자.'],
    ['Từ từ thôi em, bữa nay xài hơn nửa rồi đó.', '천천히 쓰자. 오늘 쓸 돈 반 넘게 썼어.'],
    ['Món sau có cần thiệt không em? Nghĩ lại chút xíu nghen.', '다음 거, 진짜 필요한 거 맞아? 한 번만 더 생각해 봐.'],
  ] },
  warn: { face: 'worried', lines: [
    ['Khoan đã em! Tiền bữa nay gần hết rồi đó.', '잠깐만! 오늘 쓸 돈 거의 다 썼어.'],
    ['Cất bóp vô đi em! Còn chút xíu hà.', '지갑은 잠깐 넣어 두자. 얼마 안 남았어.'],
    ['Thôi, bữa nay nhiêu đó đủ rồi nghen em.', '오늘은 여기까지! 이 정도면 충분히 썼어.'],
  ] },
  over: { face: 'angry', lines: [
    ['Trời ơi em ơi, lố rồi đó! Mai bớt lại chút nghen.', '어머, 오늘 한도 넘었어! 내일은 조금만 아끼자.'],
    ['Xài nhiều quá trời luôn! Chị hết hồn à.', '너무 많이 썼잖아! 언니 깜짝 놀랐어.'],
    ['Coi chừng cuối tháng ăn mì gói đó nghen! Chị không bao đâu à.', '이러다 월말에 라면만 먹는다? 언니는 못 사 줘!'],
  ] },
  again: { face: 'cry', lines: [
    ['Mua nữa hả em? Chị thấy hết trơn đó nghen!', '또 샀어? 언니 다 보고 있다!'],
    ['Nữa hả trời? Chị khóc cho em coi nè!', '또야? 언니 진짜 운다!'],
    ['Thôi nghen em, cái bóp nó xỉu rồi kìa!', '오늘은 그만 사자. 지갑이 기절했어!'],
  ] },
  comfort: { face: 'cheer', lines: [
    ['Hôm qua lỡ rồi thì thôi, bữa nay mình làm lại nghen em.', '어제는 어제고, 오늘 다시 하면 돼.'],
    ['Không sao đâu em, bữa nay bớt chút là được hà.', '괜찮아, 그런 날도 있지. 오늘 조금만 아끼자.'],
    ['Cố lên em! Bữa nay có chị coi chung nè.', '힘내! 오늘은 언니가 같이 봐 줄게.'],
  ] },
  kept: { face: 'proud', lines: [
    ['Hôm qua em giữ được hạn mức nè. Giỏi quá trời!', '어제 한도 잘 지켰네. 진짜 멋있다!'],
    ['Hôm qua em xài khéo ghê! Chị tự hào về em lắm.', '어제 알뜰하게 썼더라? 언니가 다 뿌듯해!'],
    ['Để dành được tiền rồi nè! Bữa nay cũng vậy nghen em.', '돈 아꼈네! 오늘도 이렇게만 하자.'],
  ] },
  streak: { face: 'proud', lines: [
    // The first line says "three days", so it is used only on the third day in a row.
    ['Ba ngày liền luôn nè! Em giỏi quá trời quá đất!', '사흘 연속이야! 너 진짜 대단하다!'],
    ['Mấy ngày liền luôn đó! Chị phải đi khoe mới được.', '며칠째 계속 지키고 있네! 언니가 자랑하고 다녀야겠다.'],
    ['Cứ vầy là cuối tháng có dư đó em. Đỉnh quá trời!', '이대로면 월말에 돈 남겠는데? 완전 멋져!'],
  ] },
};

// Her question of the evening, another one each day. She asks; she never judges what was written, and she cannot read it.
export const ASK = [
  ['Bữa nay em vui nhất chuyện gì?', '오늘 뭐가 제일 좋았어?'],
  ['Bữa nay của em sao rồi?', '오늘 하루 어땠어?'],
  ['Bữa nay em ăn gì ngon nhất?', '오늘 먹은 것 중에 뭐가 제일 맛있었어?'],
  ['Bữa nay có ai làm em cười không?', '오늘 누구 덕분에 웃었어?'],
  ['Bữa nay em muốn khen mình chuyện gì?', '오늘 너한테 칭찬해 주고 싶은 거 있어?'],
  ['Bữa nay có gì mệt không? Kể chị nghe nè.', '오늘 힘든 일은 없었어? 언니한테 말해 봐.'],
  ['Mai em muốn làm gì nè?', '내일은 뭐 하고 싶어?'],
];
// Her note under a day that has a line: the first for today, the others for earlier days.
export const MEMO = [
  ['Bữa nay em giỏi lắm. Mai kể chị nghe tiếp nghen!', '오늘도 수고했어! 내일도 한 줄 들려줘.'],
  ['Mỗi ngày một dòng vầy, gom lại là thành nhật ký của em đó.', '이런 한 줄이 모여서 네 다이어리가 되는 거야.'],
  ['Để dành mấy dòng này nghen. Sau này đọc lại, quý lắm đó em.', '이 한 줄 잘 간직해 둬. 나중에 읽으면 소중할 거야.'],
];

// Situations whose three lines have a voice file.
export const VOICED = ['first', 'half', 'warn', 'over', 'again', 'comfort', 'kept', 'streak'];

// Speech bubble only, because they hold amounts or names that a recorded voice cannot say.
export const BUBBLES = {
  hello: { face: 'normal', text: ['Bữa nay em được xài {r} nghen.', '오늘은 {r}까지 써도 돼.'] },
  good: { face: 'normal', text: ['Còn {r} nữa đó. Xài từ từ thôi nghen em.', '아직 {r} 남았어. 천천히 써.'] },
  half: { face: 'cheer', text: ['Hơn nửa rồi đó em. Còn {r} thôi nghen.', '절반 넘게 썼어. 이제 {r} 남았어.'] },
  warn: { face: 'worried', text: ['Khoan đã em! Chỉ còn {r} thôi.', '잠깐만! 이제 {r}밖에 안 남았어.'] },
  over: { face: 'angry', text: ['Trời ơi em ơi! Vượt {o} rồi đó!', '어머, {o}이나 넘었어! 오늘은 그만 쓰자.'] },
  none: { face: 'proud', text: ['Bữa nay em không xài đồng nào. Giỏi quá trời luôn!', '오늘은 한 푼도 안 썼네. 완전 멋지다!'] },
  sleepy: { face: 'sleepy', text: ['Bữa nay của em sao rồi? Có xài gì thì ghi luôn nghen.', '오늘 하루 어땠어? 쓴 돈 있으면 지금 적어 두자.'] },
  broke: { face: 'cry', text: ['Hết tiền xài rồi em ơi. Đang thiếu {o} tới ngày lãnh lương đó.', '쓸 돈이 다 떨어졌어. 월급날까지 {o}이 모자라.'] },
  top: { face: 'normal', text: ['Tháng này em xài nhiều nhất là {c} đó nghen.', '이번 달에는 {c}에 제일 많이 썼네.'] },
  less: { face: 'proud', text: ['{c} bớt được {r} so với tháng trước. Giỏi ghê em!', '한 달 전보다 {c} 지출이 {r} 줄었네! 완전 멋지다.'] },
  catWarn: { face: 'worried', text: ['Khoan đã em! Tiền {c} tháng này chỉ còn {r} thôi.', '잠깐만! 이번 달 {c} 한도가 {r}밖에 안 남았어.'] },
  catOver: { face: 'angry', text: ['Tiền {c} tháng này lố rồi đó em! Từ từ thôi nghen.', '이번 달 {c} 한도를 넘었어! 이제 좀 참아 보자.'] },
  topPast: { face: 'normal', text: ['Tháng đó em xài nhiều nhất là {c} đó nghen.', '그달에는 {c}에 제일 많이 썼네.'] },
  empty: { face: 'sleepy', text: ['Chưa có gì để coi hết trơn.', '아직 볼 게 없네.'] },
};
