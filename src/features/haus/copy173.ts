import {wording} from '../../i18n/wording.js'
import {getLocale,t} from '../../i18n/locale'
import {nameFor} from '../../i18n/records'

// Keep interaction IDs and saved room data independent of display language.
const labels: Record<string,[string,string]> = {
 '로비':['Lobby','ロビー'], '거실':['Lounge','リビング'], '내 방':['My room','自室'],
 '복도':['Hall','廊下'], '전시실':['Gallery','展示室'], '시네마':['Cinema','シネマ'], '공연장':['Arena','会場'],
 '현관':['Entrance','玄関'], '베란다':['Balcony','ベランダ'], '주방':['Kitchen','キッチン'],
 '돌아가기':['Back','戻る'], '설정':['Settings','設定'], '공간 설정':['Room settings','空間設定'],
 '닫기':['Close','閉じる'], 'HAUS 공간':['HAUS rooms','HAUS の部屋'],
 '공간 효과음':['Room sounds','空間効果音'], '효과음':['Sound','効果音'], '성능 표시':['Performance stats','パフォーマンス表示'],
 '3D 절약':['3D Eco','3D 省電力'], '3D 선명':['3D Sharp','3D 高精細'], '2D 안내':['2D guide','2D ガイド'],
 '실내 조명':['Room lighting','室内照明'], '자연스러운 빛':['Natural','自然光'], '따뜻한 조명':['Warm','暖色'],
 '영화 감상':['Movie','映画鑑賞'], '간접조명 밝기':['Ambient brightness','間接照明の明るさ'],
 '간접조명 색온도':['Ambient color temperature','間接照明の色温度'], '색온도':['Color temperature','色温度'],
 '기본 조명':['Reset lighting','照明を初期化'], '실내 조명만 바뀌어요　영상과 전시 사진의 색은 그대로예요':['Only the room lighting changes　Videos and photos keep their original colors','室内照明のみ変更されます　動画や展示写真の色は変わりません'],
 '포토존':['Photo spot','撮影スポット'], '포토월':['Photo wall','フォトウォール'], '방명록':['Guestbook','芳名帳'],
 '화보':['Edition','画報'], '내 방으로':['My room','自室へ'], '로비로':['Lobby','ロビーへ'], '거실로':['Lounge','リビングへ'],
 '복도로':['Hall','廊下へ'], '전시실로':['Gallery','展示室へ'], '시네마 입장':['Enter cinema','シネマに入る'],
 '엘리베이터':['Elevator','エレベーター'], '오늘의 공지':['Today’s notices','今日のお知らせ'],
 '침대 보기':['Bed view','ベッドを見る'], '머신 가까이 보기':['Coffee machine','マシンを見る'], '침대에 앉기':['Sit on the bed','ベッドに座る'],
 '의자에 앉기':['Take a seat','椅子に座る'], '일어나기':['Stand up','立ち上がる'], '굿즈 꺼내기':['Unpack goods','グッズを取り出す'],
 '방 꾸미기':['Decorate room','模様替え'], '택배':['Parcels','宅配便'], '휴대폰':['Phone','スマホ'], '서울 창가':['Seoul view','ソウルの景色'],
 '컴퓨터':['Computer','パソコン'], '사인 폴라':['Signed Polaroids','サイン入りチェキ'], 'Objekt 액자':['Objekt frames','Objekt フレーム'],
 '배지':['Badges','バッジ'], '앨범':['Albums','アルバム'], '티켓':['Tickets','チケット'], '비밀 서랍':['Secret drawer','秘密の引き出し'],
 '기념 액자':['Keepsake frame','記念フレーム'], '달력':['Calendar','カレンダー'], '응원봉':['Lightstick','ペンライト'],
 '시그널':['SIGNAL','SIGNAL'], '장충 공연장':['Jangchung Arena','奨忠体育館'], 'TV 보기':['Watch TV','テレビを見る'],
 '커피 내리기':['Make coffee','コーヒーを淹れる'], '커피 추출 중…':['Brewing…','抽出中…'], '빈 잔으로 바꾸기':['New cup','空のカップに替える'],
 '냉장고 사진':['Fridge photos','冷蔵庫の写真'], '프로필':['Profile','プロフィール'], '플레이리스트':['Playlist','プレイリスト'],
 '참여 음반':['Discography','参加アルバム'], '멤버 일정':['Member schedule','メンバーの予定'], '복도로 돌아가기':['Back to hall','廊下へ戻る'],
 '전시관 지도':['Gallery map','展示マップ'], '전시 안내':['Visitor guide','展示案内'], '음반 벽':['Album wall','アルバムの壁'],
 '멤버 벽':['Member wall','メンバーの壁'], '공연 벽':['Concert wall','公演の壁'], '입구 시점':['Entrance view','入口の視点'],
 '음반과 멤버 전시실':['Albums and members','アルバムとメンバーの展示'], '24명 보기':['All 24 members','24人を見る'],
 '연지 졸업 기념':['YeonJi’s graduation','ヨンジの卒業記念'], '졸업 기념 액자':['Graduation frame','卒業記念フレーム'],
 '전시 해설':['Exhibit notes','展示解説'], '다음 관':['Next gallery','次の展示室'], '이전 관':['Previous gallery','前の展示室'],
 '본관으로':['Main gallery','本館へ'], '전시관으로':['Back to gallery','展示室へ'], '다른 멤버의 방':['Other members’ rooms','他のメンバーの部屋'],
 '스물네 빛':['24 lights','24の光'], 'LOVE&POP 단체 사진':['LOVE&POP group photo','LOVE&POP 集合写真'],
 '음반 목록':['Album list','アルバム一覧'], '시즌 팩과 응원봉':['Season packs and lightsticks','シーズンパックとペンライト'],
 '내 소장품':['My collection','コレクション'], 'MV와 Base 기록':['MVs and Base records','MV と Base の記録'],
 '공연 연표':['Concert timeline','公演年表'], '멤버 사진':['Member photos','メンバーの写真'], '발매 음반':['Releases','リリース'],
 '음반 정보':['Album details','アルバム情報'], '시즌 팩 개봉':['Open season pack','シーズンパック開封'],
 '활동 기록':['Activity log','活動記録'], '제작자 휴대폰':['Creator’s phone','制作者のスマホ'],
 'HAUS의 문을 열고 있어요':['Opening HAUS…','HAUS を開いています'], '공간 불러오는 중':['Loading room','空間を読み込み中'],
 '오늘의 시그널':['Today’s SIGNAL','今日の SIGNAL'], '상상을 전부 구현해버리기':['Bringing every idea to life','想像をすべて形にする'],
 '전시 정보를 펼치고 있어요':['Loading the exhibit…','展示情報を開いています'], '굿즈를 꺼내고 있어요':['Unpacking…','グッズを取り出しています'],
 '방을 준비하고 있어요':['Preparing the room…','部屋を準備しています'], '시네마 입장 중…':['Entering the cinema…','シネマに入っています…'],
 '장충체육관으로 입장 중…':['Entering Jangchung Arena…','奨忠体育館に入っています…'],
}
export function H(text:string):string{
 const lang=getLocale()
 if(lang==='ko')return wording(text)
 const room=/^(S\d\d) .+ (입장|준비 중)$/.exec(text)
 if(room){
  const state=room[2]==='입장'?['Enter','入室']:['Coming soon','準備中']
  return room[1]+' '+nameFor(room[1] as `S${string}`)+' '+state[lang==='en'?0:1]
 }
 if(text==='멤버 사진 S01 – S24')return H('멤버 사진')+' S01 – S24'
 return wording(labels[text]?.[lang==='en'?0:1]??t(text))
}
