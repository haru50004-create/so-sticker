// The character: pictures, words and voice files. Everything about "má" is in this one file.
//
// To change the look: replace the pictures in girl/ (or point a face to another file).
// To change a sentence: edit it here. Its voice file is voice/<situation>-<number>.mp3,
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
    ['Con ghi lại rồi hả? Ngoan quá hà!', '벌써 적었어? 아이고, 기특해라!'],
    ['Vậy mới giỏi chớ! Xài gì cũng ghi lại nghen con.', '그래야지! 뭘 사든 꼭 적어 둬.'],
    ['Má thấy rồi nghen. Ghi liền vậy là má yên tâm!', '엄마가 봤어. 바로바로 적으니까 안심이 되네!'],
  ] },
  half: { face: 'cheer', lines: [
    ['Hơn nửa rồi đó con, món sau nghĩ kỹ nghen.', '벌써 절반 넘었네. 다음 건 잘 생각해 보고 사.'],
    ['Từ từ thôi con, xài hơn nửa rồi đó nghen.', '천천히 써. 벌써 절반 넘게 썼어.'],
    ['Món sau có cần thiệt không con? Nghĩ lại giùm má nghen.', '다음 거, 진짜 필요한 거야? 한 번만 더 생각해 봐.'],
  ] },
  warn: { face: 'worried', lines: [
    ['Khoan đã con! Bữa nay gần hết tiền rồi đó nghen.', '잠깐만! 오늘 쓸 돈 거의 다 썼어.'],
    ['Cất bóp vô đi con! Sắp hết tiền bữa nay rồi đó.', '지갑 집어넣어! 오늘 쓸 돈 얼마 안 남았어.'],
    ['Thôi thôi, bữa nay nhiêu đó đủ rồi nghen con.', '그만, 그만! 오늘은 이 정도면 됐어.'],
  ] },
  over: { face: 'angry', lines: [
    ['Mèn đét ơi con ơi! Tiền chứ đâu phải lá mít!', '아이고, 얘가! 돈이 무슨 나뭇잎인 줄 알아?'],
    ['Trời đất ơi! Xài lố rồi con ơi!', '세상에! 돈을 너무 많이 썼잖아!'],
    ['Con ơi là con! Cuối tháng tính ăn mì gói hả?', '얘가 정말! 월말에 라면만 먹고 살 거야?'],
  ] },
  again: { face: 'cry', lines: [
    ['Mua nữa hả con? Má thấy hết trơn rồi đó nghen!', '또 샀어? 엄마가 다 보고 있다!'],
    ['Nữa hả trời? Má khóc cho con coi nè!', '또야? 엄마 진짜 운다!'],
    ['Thôi nghen con, cái bóp nó xỉu rồi kìa!', '이제 그만 사. 지갑이 기절했잖아!'],
  ] },
  comfort: { face: 'cheer', lines: [
    ['Hôm qua lỡ rồi thì thôi, bữa nay mình làm lại nghen con.', '어제는 어쩔 수 없지. 오늘 다시 잘해 보자.'],
    ['Không sao đâu con, bữa nay ráng chút là được hà.', '괜찮아, 오늘 조금만 아끼면 돼.'],
    ['Cố lên con! Bữa nay má coi chừng tiếp cho.', '힘내! 오늘도 엄마가 지켜봐 줄게.'],
  ] },
  kept: { face: 'proud', lines: [
    ['Hôm qua con giữ được hạn mức nè. Giỏi dữ thần, má thương!', '어제 한도 잘 지켰네. 정말 잘했어, 사랑해!'],
    ['Hôm qua con xài đâu ra đó. Má mừng ghê!', '어제는 알뜰하게 썼네. 엄마가 다 뿌듯하다!'],
    ['Giữ được tiền rồi nè! Con của má giỏi quá hà!', '돈 아꼈네! 우리 딸 최고야!'],
  ] },
  streak: { face: 'proud', lines: [
    // The first line says "three days", so it is used only on the third day in a row.
    ['Ba ngày liền luôn nè! Con gái má giỏi quá trời quá đất!', '사흘 연속이야! 우리 딸 진짜 대단하다!'],
    ['Mấy ngày liền luôn đó nghen! Má đi khoe hàng xóm liền!', '며칠째 계속 지키고 있네! 이웃집에 자랑하러 가야겠다!'],
    ['Giỏi dữ vậy trời! Cứ vầy là cuối tháng có dư nghen con.', '정말 대단하네! 이대로면 월말에 돈 남겠다.'],
  ] },
};

// Situations whose three lines have a voice file.
export const VOICED = ['first', 'half', 'warn', 'over', 'again', 'comfort', 'kept', 'streak'];

// Speech bubble only, because they hold amounts or names that a recorded voice cannot say.
export const BUBBLES = {
  hello: { face: 'normal', text: ['Bữa nay con được xài {r} nghen.', '오늘은 {r}까지 써도 돼.'] },
  good: { face: 'normal', text: ['Còn {r} nữa đó. Xài từ từ thôi nghen con.', '아직 {r} 남았어. 천천히 써.'] },
  half: { face: 'cheer', text: ['Hơn nửa rồi đó con. Còn {r} thôi nghen.', '절반 넘게 썼어. 이제 {r} 남았어.'] },
  warn: { face: 'worried', text: ['Khoan đã con! Chỉ còn {r} thôi.', '잠깐만! 이제 {r}밖에 안 남았어.'] },
  over: { face: 'angry', text: ['Trời đất ơi con ơi! Vượt {o} rồi đó!', '아이고, 얘가! {o}이나 넘겼잖아!'] },
  none: { face: 'proud', text: ['Bữa nay con không xài đồng nào. Má thương quá hà!', '오늘은 한 푼도 안 썼네. 아이고, 예뻐라!'] },
  sleepy: { face: 'sleepy', text: ['Tối rồi mà chưa ghi gì hết. Bữa nay con có xài gì không?', '벌써 저녁인데 적은 게 없네. 오늘 돈 쓴 거 있어?'] },
  broke: { face: 'cry', text: ['Hết tiền xài rồi con ơi. Đang thiếu {o} tới ngày lãnh lương đó.', '쓸 돈이 다 떨어졌어. 월급날까지 {o}이 모자라.'] },
  top: { face: 'normal', text: ['Tháng này con xài nhiều nhất là {c} đó nghen.', '이번 달에는 {c}에 제일 많이 썼네.'] },
  topPast: { face: 'normal', text: ['Tháng đó con xài nhiều nhất là {c} đó nghen.', '그달에는 {c}에 제일 많이 썼네.'] },
  empty: { face: 'sleepy', text: ['Chưa có gì để coi hết trơn.', '아직 볼 게 없네.'] },
};
