import { L } from '../../i18n/inline183'

type Slot = 'intro' | 'birthday' | 'day' | 'night'
type Copy = [ko:string, en:string, ja:string]
type Selection = [id:string, title:Copy, line:Copy]
type Picks = {
  name: Copy
  intro: [id:string, title:string]
  birthday: [id:string, title:Copy]
  day: Selection
  night: Selection
}

// Curated from the official channel credits in the local video catalogue.
// The S07 and S14 birthday films feature the pair, one broadcast per year.
// Use the video store shared by Life, and check actual availability before displaying a link.
const picks:Record<string,Picks> = {
  S01: {
    name: ['서연아','SeoYeon','ソヨン'],
    intro: ['jn2hiI7rqTA','YoonSeoYeon.SSS'],
    birthday: ['TRQszHJe04o',['서연이의 생일을 축하합니다','Happy birthday, SeoYeon','ソヨン、お誕生日おめでとう']],
    day: ['hKV0wPCo4oE',['서연이랑 아이스크림 때리러 갈 WAV 구함','Ice cream with SeoYeon','ソヨンとアイスを食べに'],['서연아, 나도 한 입만!','Save me a scoop, SeoYeon!','ソヨン、私にもひと口！']],
    night: ['W-GKDijF8nE',['서연이가 꽂힌 그 책은?','The book SeoYeon loves','ソヨンが夢中になった本は？'],['서연이 책장엔 어떤 책이 있을까?','What’s on SeoYeon’s bookshelf?','ソヨンの本棚にはどんな本があるかな？']],
  },
  S02: {
    name: ['혜린아','HyeRin','ヘリン'],
    intro: ['s8gVSZGj0eg','JeongHyeRin.SSS'],
    birthday: ['j0PWSqPExzk',['혜린 생일','HyeRin’s birthday','ヘリンの誕生日']],
    day: ['hYza6Y03O9c',['나 춤추는 혜린이 좋아했네','I love watching HyeRin dance','踊るヘリンが好きだった'],['혜린이 춤은 한 번 더 봐야 해','One more dance, HyeRin','ヘリンのダンスはもう一回']],
    night: ['vlzFI91PNyo',['혜린의 일주일','A week with HyeRin','ヘリンの一週間'],['혜린이의 일주일, 같이 볼래?','A week with HyeRin in one evening','今夜はヘリンの一週間を一緒に']],
  },
  S03: {
    name: ['지우야','JiWoo','ジウ'],
    intro: ['p4De1B1_fgg','LeeJiWoo.SSS'],
    birthday: ['dRX0HaTifJI',['지우 선배 생일 축하해요','Happy birthday, JiWoo','ジウ先輩、お誕生日おめでとう']],
    day: ['hu8EITiVn0c',['지우의 첫 브이로그','JiWoo’s first vlog','ジウの初めてのVlog'],['첫 브이로그 속 지우 기억나?','JiWoo’s first day as a vlogger','ジウが初めてVlogを撮った日']],
    night: ['mDiDybA89IY',['퇴근요정 이지우','JiWoo clocks out','お仕事帰りのジウ'],['퇴근길에 지우 만나고 갈래?','Heading home with JiWoo?','帰り道にジウに会っていく？']],
  },
  S04: {
    name: ['채연아','ChaeYeon','チェヨン'],
    intro: ['SHEG7dGmQNs','KimChaeYeon.SSS'],
    birthday: ['NDHBREuMvS4',['채연이가 우당탕탕 생일을 보내는 법','ChaeYeon’s eventful birthday','チェヨンのドタバタな誕生日']],
    day: ['HaCEltB5BbI',['LG 트윈스 승리요정 채연 등판','ChaeYeon at the LG Twins game','LGツインズの勝利の女神チェヨン'],['채연이 따라 잠실로 갈까?','Off to the ballpark with ChaeYeon?','チェヨンと蚕室の球場に行く？']],
    night: ['IM2PdiKRitQ',['ASMR 하는 법','ChaeYeon’s guide to ASMR','チェヨンのASMR講座'],['잠들기 전엔 채연이의 ASMR','Bedtime ASMR with ChaeYeon','おやすみ前にチェヨンのASMR']],
  },
  S05: {
    name: ['유연아','YooYeon','ユヨン'],
    intro: ['9MmAfgGp5kY','KimYooYeon.SSS'],
    birthday: ['v_86ijxnqu4',['여신 탄신일','Birthday of a goddess','女神の誕生日']],
    day: ['tIewFwQO9zw',['SSStudy with YooYeon','SSStudy with YooYeon','SSStudy with YooYeon'],['유연이 옆에 책 한 권 펴볼까?','Study alongside YooYeon?','ユヨンの隣で本を開こうか']],
    night: ['K_vMG9jOx0o',['유연토끼와 보름달','Bunny YooYeon and the full moon','ユヨンうさぎと満月'],['달을 보면 유연토끼가 생각나','The moon reminds me of YooYeon','月を見るとユヨンうさぎを思い出す']],
  },
  S06: {
    name: ['수민아','SooMin','スミン'],
    intro: ['06wTMW8Dmmg','KimSooMin.SSS'],
    birthday: ['Bq6nm-OR1G8',['수민이의 숨무살 생일파티','SooMin’s twentieth birthday party','スミンの二十歳の誕生日パーティー']],
    day: ['9kOmnnF9HT4',['홈 카페가 어려운 수민','SooMin’s home café challenge','おうちカフェに苦戦するスミン'],['수민이네 카페 첫 손님 할래','First in line at SooMin’s café','スミンのカフェの最初のお客さんになりたい']],
    night: ['PB8ZGB9_g3I',['게임 소녀 수민이는 무서울 것 없지','Fearless gamer SooMin','ゲーム少女スミンは怖いものなし'],['수민이랑 딱 한 판만 더','One more round with SooMin','スミンとあと一回だけ']],
  },
  S07: {
    name: ['나경아','NaKyoung','ナギョン'],
    intro: ['MdU7A0ZY0e0','KimNaKyoung.SSS'],
    birthday: ['QuWIruVreOU',['랜선 생일 파티','An online party for NaKyoung and SoHyun','ナギョンとソヒョンのオンライン誕生会']],
    day: ['oAA1PIM9Zco',['비 온 뒤 인생샷 건지는 법','A perfect shot after the rain','雨上がりに最高の一枚を撮る方法'],['비가 그치면 나경이처럼 한 컷','An after-rain photo, NaKyoung style','雨が上がったらナギョンみたいに一枚']],
    night: ['NtBSEMKZnx4',['허당냥의 공개 편지','NaKyoung’s open letter','ナギョンの公開手紙'],['나경이 편지를 다시 꺼내는 밤','Revisiting NaKyoung’s letter tonight','ナギョンの手紙を読み返す夜']],
  },
  S08: {
    name: ['유빈아','YuBin','ユビン'],
    intro: ['y17ziu1sN9M','GongYuBin.SSS'],
    birthday: ['8V5DGu_D-Ns',['유밤이 생일파티 시작합니다','Let YuBin’s party begin','ユビンの誕生会、始まります']],
    day: ['xkJlhb7Cmj4',['유빈이 해가 떴습니다','Here comes the sun, YuBin','ユビンの太陽が昇りました'],['오늘의 햇살은 유빈이야','YuBin is today’s sunshine','今日のおひさまはユビン']],
    night: ['6hiDNm6UMPw',['유빈의 첫요리','YuBin’s first dish','ユビンの初めての料理'],['유빈이 첫 요리, 기억나?','Remember YuBin’s first dish?','ユビンの初めての料理、覚えてる？']],
  },
  S09: {
    name: ['카에데야','Kaede','カエデ'],
    intro: ['u8ppSyqVifM','Kaede.SSS'],
    birthday: ['oOIa6tWVbuU',['수달 마을 이장님 생일파티','The mayor of Otter Village’s party','ラッコ村の村長のお誕生会']],
    day: ['LBcTYqyDHuM',['볼링까지 잘 치는 카에데 언니','Kaede can bowl too','ボウリングも上手なカエデ'],['카에데는 볼링도 잘해?','Kaede can bowl, too?','カエデはボウリングも得意なの？']],
    night: ['e1NpfW7TqVw',['SIGNAL 찐 애청자 인증한 카에데','Kaede, a true SIGNAL fan','SIGNALの大ファン、カエデ'],['카에데도 SIGNAL 챙겨 보네','Kaede keeps up with SIGNAL, too','カエデもSIGNALを見てるんだね']],
  },
  S10: {
    name: ['다현아','DaHyun','ダヒョン'],
    intro: ['tuGbExoxJEk','SeoDaHyun.SSS'],
    birthday: ['8WLyLMi_1HA',['행복한 소다 데이','Happy Soda Day','幸せなソダデー']],
    day: ['MOYRwww284E',['한림 매점퀸 is Back','The queen of Hanlim’s snack bar','ハンリムの売店クイーンが帰ってきた'],['다현아, 매점에서 뭐 먹을까?','What’s good at the snack bar, DaHyun?','ダヒョン、売店で何食べよう？']],
    night: ['M9ZN_Q0SJNA',['1년 전의 다현이가 1년 후 다현이에게','From DaHyun to herself a year later','一年前のダヒョンから一年後の自分へ'],['일 년 전 다현이의 마음이 닿는 밤','A message from DaHyun a year ago','一年前のダヒョンの思いが届く夜']],
  },
  S11: {
    name: ['코토네야','Kotone','コトネ'],
    intro: ['sgofk7_3Auc','Kotone.SSS'],
    birthday: ['u7a55_5Bu60',['코토네의 생일을 Rekord 해요','Rekord Kotone’s birthday','コトネの誕生日をRekordしよう']],
    day: ['BG3ZbrmQmSo',['자연 속을 달리는 코토네','Kotone runs through the countryside','自然の中を走るコトネ'],['토네랑 바람 쐬러 가자','Fresh air with Kotone','コトネと風に当たりに行こう']],
    night: ['Dplov6xPISk',['기묘한 코토네','Strange Kotone','不思議なコトネ'],['잠깐, 기묘한 코토네라고?','Wait, strange Kotone?','えっ、不思議なコトネ？']],
  },
  S12: {
    name: ['연지야','YeonJi','ヨンジ'],
    intro: ['zm0RcfeLn5E','KwakYeonJi.SSS'],
    birthday: ['NeZY3vAqshQ',['곽곽곽연지의 생생생일카페 탐험기','YeonJi’s birthday café tour','ヨンジのセンイルカフェ巡り']],
    day: ['mKyQA4p6JGc',['직접 편집해 온 휴가 브이로그','A holiday vlog edited by YeonJi','ヨンジが編集した休暇のVlog'],['연지가 직접 편집한 여름 한 편','Summer, edited by YeonJi','ヨンジが自分で編集した夏の記録']],
    night: ['tsbj8liVPHc',['한여름밤 광안리에서 연지 Never Die','YeonJi’s summer night at Gwangalli','真夏の夜の広安里とヨンジ'],['연지랑 광안리 여름밤으로','A summer night with YeonJi by the sea','ヨンジと広安里の夏の夜へ']],
  },
  S13: {
    name: ['니엔아','Nien','ニエン'],
    intro: ['wEYqWLA9E1o','Nien.SSS'],
    birthday: ['87ucsFSQ6Bo',['tripleS의 보물 니엔 탄신일','Nien’s birthday','ニエンの誕生日']],
    day: ['JaDlyTxT9qs',['빵순이 니엔','Nien loves bread','パンが大好きなニエン'],['니엔아, 빵은 뭘 고를까?','Which bread would you pick, Nien?','ニエン、どのパンにする？']],
    night: ['k0oi_M5aB_E',['녠PD님의 V-LOG 최종본','Director Nien’s vlog','ニエンPDのVlog完成版'],['녠 피디님, 오늘도 잘 볼게요','Let’s see that vlog, Director Nien!','ニエンPD、今日も楽しみ！']],
  },
  S14: {
    name: ['소현아','SoHyun','ソヒョン'],
    intro: ['cw2MwQ4p9FA','ParkSoHyun.SSS'],
    birthday: ['F_URU1NXE94',['나경과 소현의 10월 13일','October 13 with SoHyun and NaKyoung','ソヒョンとナギョンの10月13日']],
    day: ['k86L875oXjY',['소현 프로듀서 모드 ON','Producer SoHyun at work','プロデューサーソヒョンのスイッチON'],['프로듀서 박소현을 좋아해','I love seeing SoHyun produce','プロデューサーのソヒョンが好き']],
    night: ['FcupUBbiSws',['같이 산책 갈까요?','Shall we take a walk?','一緒に散歩しませんか？'],['소현이가 산책 가자는데?','SoHyun’s asking us out for a walk','ソヒョンがお散歩に誘ってるよ']],
  },
  S15: {
    name: ['신위야','Xinyu','シンウィー'],
    intro: ['-YNkqDlBkMY','Xinyu.SSS'],
    birthday: ['Mf2deXFDygE',['예쁜 나이가 된 여신위','Xinyu turns a year older','ひとつ大人になったシンウィー']],
    day: ['whYdlaTtVMU',['신위와 우슈 대결 하고 싶은 사람','A wushu match with Xinyu','シンウィーと武術で対決'],['신위랑 우슈 대결할 WAV?','Who’s up for wushu with Xinyu?','シンウィーと武術で対決するWAVは？']],
    night: ['0UCizBjFMjE',['영원히 끝나지 않을 신위의 쿵푸면 뽑기','Xinyu’s never-ending noodles','シンウィーの終わらないカンフー麺'],['신위야, 그 면은 언제 끝나?','Do those noodles ever end, Xinyu?','シンウィー、その麺はどこまで続くの？']],
  },
  S16: {
    name: ['마유야','Mayu','マユ'],
    intro: ['tsuyF4z7Kns','Mayu.SSS'],
    birthday: ['JbtaNmfd8xA',['마유 생일 축하해 주세유','Celebrate Mayu’s birthday','マユのお誕生日をお祝いしよう']],
    day: ['RSKoVyBa_-c',['아침 빛 속에서','In the morning light','朝の光の中で'],['마유로 시작하는 아침','Mornings with Mayu','マユと始める朝']],
    night: ['_cdu6m_jvuE',['마유로그','Mayu’s vlog','マユログ'],['하루 끝엔 마유로그 한 편','Ending the day with Mayu’s vlog','一日の終わりにマユログを一本']],
  },
  S17: {
    name: ['린아','Lynn','リン'],
    intro: ['S33GV97KXGk','Lynn.SSS'],
    birthday: ['llRNuqVNWDA',['아기 상어 린의 반짝반짝 생일 이야기','Lynn’s sparkling birthday story','リンのキラキラした誕生日のお話']],
    day: ['yXbQTyJ-NKU',['Dancing with Lynn','Dancing with Lynn','Dancing with Lynn'],['린이 따라 한 번 춰 볼까?','Dance along with Lynn?','リンと一緒に踊ってみる？']],
    night: ['9qMrDOxcHNI',['VV의 1위의 순간!','VV’s winning moment','VVが一位になった瞬間'],['린아, 우리 그날 1위 했잖아','Lynn, remember that win?','リン、あの日の一位を覚えてる？']],
  },
  S18: {
    name: ['주빈아','JooBin','ジュビン'],
    intro: ['Tig5Lt8N12Y','JooBin.SSS'],
    birthday: ['JJrBNGM3g2Q',['빈이의 생일 파티에 초대합니다','An invitation to JooBin’s birthday party','ジュビンの誕生会にご招待']],
    day: ['mbvcNko4Yfs',['빈모닝','Good morning, JooBin','ビンモーニング'],['오늘도 빈모닝!','Morning, JooBin!','今日もビンモーニング！']],
    night: ['Z7uy2ENv8Tw',['나랑 파자마 파티 할 사람!','Who’s up for a pajama party?','一緒にパジャマパーティーする人！'],['주빈이 파자마 파티에 갈 사람?','Who’s in for JooBin’s pajama party?','ジュビンのパジャマパーティーに行く人？']],
  },
  S19: {
    name: ['하연아','HaYeon','ハヨン'],
    intro: ['bpVG7JttVVM','JeongHaYeon.SSS'],
    birthday: ['Cqab3w_8SDg',['하연 요정님의 생신이시다','Fairy HaYeon’s birthday','妖精ハヨンのお誕生日']],
    day: ['kU7NZqQjYG4',['점심 먹고 나랑 운동장 돌 사람!','A lap of the field after lunch','お昼の後に校庭を一周'],['하연이랑 운동장 한 바퀴 어때?','A lap of the field with HaYeon?','ハヨンと校庭を一周しない？']],
    night: ['A_SSyMjme4c',['정화백이 그린 24명','HaYeon draws all 24 members','ハヨン画伯が描いた24人'],['하연이 그림 속 24명을 찾아봐','Find all 24 in HaYeon’s drawings','ハヨンの絵から24人を見つけよう']],
  },
  S20: {
    name: ['시온아','ShiOn','シオン'],
    intro: ['_OTK4AZ0uHc','ParkShiOn.SSS'],
    birthday: ['8yLHnkUb8xQ',['빵숀 생일 축하하숀','Happy birthday, ShiOn','シオン、お誕生日おめでとう']],
    day: ['DvHr1Qz5olg',['시온이의 목소리가 너무 예뻐서','ShiOn’s beautiful voice','シオンの声があまりにも綺麗で'],['시온이 목소리가 듣고 싶은 날','When you miss ShiOn’s voice','シオンの声が聴きたくなる日']],
    night: ['WVsPEeISqao',['숀이랑 밤 산책','A night walk with ShiOn','シオンと夜のお散歩'],['오늘 밤은 시온이랑 걸을까?','A walk with ShiOn tonight?','今夜はシオンと歩こうか？']],
  },
  S21: {
    name: ['채원아','ChaeWon','チェウォン'],
    intro: ['BqtKrYKOPd4','KimChaeWon.SSS'],
    birthday: ['YsGezcaTqh8',['채원 공주님 생일 축하하거라','Princess ChaeWon’s birthday','チェウォン姫のお誕生日']],
    day: ['uPIKTjlVtgM',['나야 채원이가 만든 딸기 케이크','ChaeWon’s strawberry cake','チェウォンが作ったいちごケーキ'],['채원이가 만든 케이크 한 조각','A slice of ChaeWon’s strawberry cake','チェウォンのいちごケーキをひと切れ']],
    night: ['aViB4XcvcO4',['핑크 머리 미소녀의 도쿄 라이프','Pink-haired ChaeWon in Tokyo','ピンク髪のチェウォンの東京暮らし'],['핑크 머리 채원이 따라 도쿄로','Off to Tokyo with pink-haired ChaeWon','ピンク髪のチェウォンと東京へ']],
  },
  S22: {
    name: ['설린아','Sullin','ソルリン'],
    intro: ['FhgCueX2QSc','Sullin.SSS'],
    birthday: ['7jwt-ykA8pg',['설린이 생일이다 소리 질러!','Make some noise for Sullin’s birthday!','ソルリンのお誕生日、声を上げて！']],
    day: ['t-QhxaHy4hw',['설린의 승마 실력 대공개','Sullin shows her riding skills','ソルリンの乗馬の腕前を公開'],['말 타는 설린이 본 적 있어?','Have you seen Sullin ride?','馬に乗るソルリン、見たことある？']],
    night: ['b8i_alr56OY',['타이 프린세스의 발로란트 실력 첫공개','Sullin plays VALORANT','ソルリンのVALORANT初公開'],['오늘은 설린이랑 발로란트 한 판','A round of VALORANT with Sullin','今夜はソルリンとVALORANT']],
  },
  S23: {
    name: ['서아야','SeoAh','ソア'],
    intro: ['i6ZBVTYatSk','SeoAh.SSS'],
    birthday: ['aekAE9A6j3o',['막내 서아 생일 축하해','Happy birthday to our youngest, SeoAh','末っ子ソア、お誕生日おめでとう']],
    day: ['AsCtIoJH1j4',['같이 매점 가자','Let’s head to the snack bar','一緒に売店に行こう'],['서아야, 매점 같이 가자!','Snack break with SeoAh?','ソア、一緒に売店に行こう！']],
    night: ['dxx-1KUD7wQ',['떠아의 혼잣말','SeoAh thinking out loud','ソアのひとりごと'],['떠아의 혼잣말에 귀 기울이는 밤','Listening to SeoAh think out loud','ソアのひとりごとに耳をすます夜']],
  },
  S24: {
    name: ['지연아','JiYeon','ジヨン'],
    intro: ['e2i1kBtTspg','JiYeon.SSS'],
    birthday: ['7OGy972UEtE',['아기 백조의 생일을 축하합니다','Happy birthday, little swan','小さな白鳥さん、お誕生日おめでとう']],
    day: ['Z1wILC_cXR8',['S24가 걸어온 발레의 길','JiYeon’s ballet journey','ジヨンが歩んだバレエの道'],['발레를 하던 지연이를 만나러','Back to JiYeon’s ballet days','バレエをしていた頃のジヨンに会いに']],
    night: ['UuqRatQHYtU',['백조와 눈 마주친 순간','Eye to eye with the swan','白鳥と目が合った瞬間'],['지연이랑 눈 마주친 그 순간','That moment JiYeon met your eyes','ジヨンと目が合ったあの瞬間']],
  },
}
export function dailyClip207(id:string, slot:Slot): {id:string;title:string;line:string} | undefined {
  if (!Object.hasOwn(picks,id)) return
  const item = picks[id]
  if (slot === 'intro') {
    const [video,title] = item.intro
    return {id:video,title,line:L('처음 만난 날 기억나?', 'Remember the day we met?', '初めて会った日、覚えてる？')}
  }
  if (slot === 'birthday') {
    const [video,title] = item.birthday
    const [ko,en,ja] = item.name
    const line = L(ko+', 생일 축하해!', 'Happy birthday, '+en+'!', ja+'、お誕生日おめでとう！')
    return {id:video,title:L(...title),line}
  }
  const [video,title,line] = item[slot]
  return {id:video,title:L(...title),line:L(...line)}
}

// Editorial short titles indexed by the credited upload, not by date or member name.
export const selected207=new Map(Object.values(picks).flatMap(p=>[p.day,p.night]).map(([id,title])=>[id,title]))
export const call207=(id:string)=>picks[id]?.name[0]
