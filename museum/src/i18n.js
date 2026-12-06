import { languages } from './registry.js'

const copy = {
  ko: {
    atrium:'전시 로비', collectWork:'소장첩에 기록', posterStudio:'포스터 제작실', finale:'나의 관람 기록',
    exhibitionGuide:'전시 안내', readWork:'작품 읽기', detailReveal:'놓치기 쉬운 장면 보기', nightVisit:'야간 관람', roomZero:'ROOM 00 들어가기',
    completionTicket:'관람 완료 티켓', exhibitionLoading:'전시 여는 중', exhibitionError:'전시를 열지 못했어요',
    tourStop:'투어 {current} / {total}', leaveTour:'자유 관람으로', tourEnd:'동선 보기',
    artView:'작품만 보기', exitArtView:'감상 모드 닫기', planMagnify:'도면 확대', planList:'방 이름으로 찾기', andlessSource:'ANDLESS 서울 DAY 2 · 공식 포토 비하인드',
    lobbyPhotoAlt:'콘크리트 계단 앞에서 흰 의상을 입고 모인 tripleS 단체 사진',
    exhibition:'독립 디지털 전시', enter:'전시 입장', resume:'관람 이어가기', map:'전시 지도',
    previous:'이전 방', next:'다음 방', sound:'환경음', soundOn:'환경음 켜기', soundOff:'환경음 끄기', volume:'음량',
    soundError:'화면을 한 번 누르고 소리를 다시 켜 봐요',
    note:'큐레이터 노트', source:'사진 출처', photoAlt:'{event}의 {name}',
    converted:'원본 비율 유지 · 크기와 포맷 변경', official:'tripleS 공식 멤버 표기', presskit:'자료와 제작 정보',
    fan:'WAV가 만든 tripleS 비공식 전시', skip:'본문으로 이동', position:'현재 위치',
    visitCount:'{count} / 24 관람', visited:'관람함', unvisited:'미관람', current:'현재 방',
    mapIntro:'최애 방부터 열어도 좋아요', random:'무작위 방', ticket:'전시 티켓',
    ending:'마지막 상영', allVisited:'24개 방 관람 완료', endingTitle:'불이 꺼진 뒤',
    endingNote:'마음에 남은 방은 한 번 더 열어 봐요',
    again:'입구로', ticketChoose:'티켓에 담을 방', ticketSave:'PNG 저장', share:'공유', close:'닫기',
    ticketRetry:'티켓 다시 만들기', ticketPending:'티켓 만드는 중', ticketFail:'티켓을 만들지 못했어요',
    ticketSaved:'티켓 이미지를 저장할 수 있어요', shareFail:'PNG를 저장하거나 아래 링크를 복사해 주세요',
    shareLink:'전시 링크 공유', copyLink:'전시 링크 복사', linkCopied:'전시 링크를 복사했어요',
    copyFail:'아래에서 전시 주소를 직접 복사할 수 있어요', visitDate:'관람일', issueDate:'발행일', language:'언어',
    interaction:'작품 조작', recover:'다시 불러오기', sceneFail:'작품을 열지 못했어요 · 노트를 읽거나 다른 방으로 이동',
    offline:'오프라인 · 이 기기에 저장된 방은 계속 볼 수 있어요', online:'인터넷에 다시 연결됐어요',
    missing:'해당 주소의 방이 없어요', endingLocked:'24개 방을 모두 둘러보면 마지막 상영을 볼 수 있어요', openEnding:'엔딩 보기',
    browse:'방 둘러보기', ticketPreview:'선택한 방의 전시 티켓 이미지',
    storageError:'지금은 관람 기록을 이 탭에서만 볼 수 있어요',
  },
  en: {
    atrium:'The Atrium', collectWork:'Save to collection', posterStudio:'The Studio', finale:'My viewing record',
    exhibitionGuide:'Exhibition guide', readWork:'Read the work', detailReveal:'See the detail', nightVisit:'Night visit', roomZero:'Enter ROOM 00',
    completionTicket:'Completion ticket', exhibitionLoading:'Opening the exhibition', exhibitionError:'Couldn’t open the exhibition',
    tourStop:'Tour stop {current} of {total}', leaveTour:'Return to free viewing', tourEnd:'View the route',
    artView:'Artwork only', exitArtView:'Close artwork view', planMagnify:'Enlarge plan', planList:'Find a room by name', andlessSource:'ANDLESS Seoul Day 2 · Official photo notes',
    lobbyPhotoAlt:'tripleS in white outfits in front of a concrete staircase',
    exhibition:'Independent digital exhibition', enter:'Enter the exhibition', resume:'Resume your visit', map:'Floor plan',
    previous:'Previous room', next:'Next room', sound:'Ambient sound', soundOn:'Turn ambient sound on', soundOff:'Turn ambient sound off', volume:'Volume',
    soundError:'Tap the page once, then turn the sound on again',
    note:'Curator’s note', source:'Photograph credit', photoAlt:'{name} at {event}',
    converted:'Original proportions · resized and re-encoded', official:'Official tripleS member names', presskit:'Sources and credits',
    fan:'An unofficial tripleS exhibition made by a WAV', skip:'Skip to content', position:'Current location',
    visitCount:'{count} / 24 visited', visited:'Visited', unvisited:'Unvisited', current:'Current room',
    mapIntro:'Start with your bias or pick any room', random:'Random room', ticket:'Exhibition ticket',
    ending:'Final screening', allVisited:'All 24 rooms visited', endingTitle:'After the lights go down',
    endingNote:'Go back to the room that stayed with you',
    again:'Entrance', ticketChoose:'Room on your ticket', ticketSave:'Save PNG', share:'Share', close:'Close',
    ticketRetry:'Make a new ticket', ticketPending:'Making your ticket', ticketFail:'Couldn’t make the ticket',
    ticketSaved:'Ticket image ready to save', shareFail:'Save the PNG or share using the link below',
    shareLink:'Share exhibition link', copyLink:'Copy exhibition link', linkCopied:'Exhibition link copied',
    copyFail:'Copy the exhibition address from the field below', visitDate:'Visit date', issueDate:'Issue date', language:'Language',
    interaction:'Artwork controls', recover:'Try again', sceneFail:'Couldn’t load the work · Read the note or choose another room',
    offline:'Offline · Saved rooms are still available', online:'Back online',
    missing:'No room found at this address', endingLocked:'Visit all 24 rooms to open the final screening', openEnding:'View the ending',
    browse:'Browse rooms', ticketPreview:'Exhibition ticket for the selected room',
    storageError:'Your browser can’t save visit history between sessions',
  },
  ja: {
    atrium:'展示ロビー', collectWork:'コレクションに記録', posterStudio:'ポスター工房', finale:'私の鑑賞記録',
    exhibitionGuide:'展示案内', readWork:'作品を読む', detailReveal:'細部を見る', nightVisit:'夜間鑑賞', roomZero:'ROOM 00 に入る',
    completionTicket:'鑑賞記念チケット', exhibitionLoading:'展示資料を読み込み中', exhibitionError:'展示資料を開けませんでした',
    tourStop:'ツアー {current} / {total}', leaveTour:'自由鑑賞に戻る', tourEnd:'巡回ルートを見る',
    artView:'作品だけを見る', exitArtView:'鑑賞モードを閉じる', planMagnify:'図面を拡大', planList:'部屋の名前から探す', andlessSource:'ANDLESS ソウル DAY 2 · 公式フォトビハインド',
    lobbyPhotoAlt:'コンクリートの階段前に白い衣装で集まったtripleSのグループ写真',
    exhibition:'インディペンデント・デジタル展', enter:'展示に入る', resume:'続きから観る', map:'展示マップ',
    previous:'前の部屋', next:'次の部屋', sound:'環境音', soundOn:'環境音をオン', soundOff:'環境音をオフ', volume:'音量',
    soundError:'画面を一度タップして環境音を入れ直す',
    note:'キュレーターノート', source:'写真のクレジット', photoAlt:'{event}の{name}',
    converted:'縦横比を保持し、サイズと形式を変更', official:'tripleS 公式メンバー表記', presskit:'出典・クレジット',
    fan:'WAVがつくったtripleSの非公式展示', skip:'本文へ移動', position:'現在地',
    visitCount:'{count} / 24 室鑑賞済み', visited:'鑑賞済み', unvisited:'未鑑賞', current:'現在の部屋',
    mapIntro:'推しの部屋からでも、気になる部屋からでも', random:'ランダムに選ぶ', ticket:'展示チケット',
    ending:'最後の上映', allVisited:'24室すべて鑑賞済み', endingTitle:'灯りが消えたあと',
    endingNote:'心に残った部屋を、もう一度開く',
    again:'入口へ', ticketChoose:'チケットに載せる部屋', ticketSave:'PNGを保存', share:'共有', close:'閉じる',
    ticketRetry:'チケットを作り直す', ticketPending:'チケットを作成中', ticketFail:'チケットを作成できませんでした',
    ticketSaved:'チケット画像を保存できます', shareFail:'PNGを保存、または下のリンクをコピーして共有',
    shareLink:'展示リンクを共有', copyLink:'展示リンクをコピー', linkCopied:'展示リンクをコピーしました',
    copyFail:'下の欄から展示アドレスを直接コピーできます', visitDate:'鑑賞日', issueDate:'発行日', language:'言語',
    interaction:'作品の操作', recover:'もう一度読み込む', sceneFail:'作品を読み込めなかった・ノートを読むか別の部屋へ',
    offline:'オフライン・この端末に保存した部屋は鑑賞可能', online:'オンラインに戻りました',
    missing:'このアドレスの部屋が見つかりません', endingLocked:'24室すべてを観ると最後の上映が開きます', openEnding:'エンディングを観る',
    browse:'部屋を見る', ticketPreview:'選んだ部屋の展示チケット画像',
    storageError:'ブラウザーの設定により、鑑賞記録を次回まで保存できません',
  },
}

export function preferredLanguage(requested, stored, native) {
  if (languages.includes(requested)) return requested
  if (languages.includes(stored)) return stored
  const code = native?.toLowerCase().split('-')[0]
  return languages.includes(code) ? code : 'en'
}

export function getCopy(language) {
  return copy[language] || copy.en
}

export function format(value, fields) {
  return value.replace(/\{(\w+)\}/g, (_, key) => String(fields[key] ?? ''))
}
