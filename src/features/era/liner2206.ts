import {L} from '../../i18n/inline183'
import type {EraEdition,EraRecord} from './eraCatalog'

// Link to the reviewed records by stable chapter key, never by mutable episode position.
type Lines=[ko:string,en:string,ja:string]
type Path={intro:Lines; stops:string[]}
export const readingPaths:Record<string,Path>={
  msnz:{
    intro:['네 리더의 첫인사를 기억해 두세요  파트를 고르던 그 목소리가 어느 팀의 노래에서 들리는지 찾는 재미가 있어요',
      'Listen to the four leaders introduce themselves, then see who picks each part before the four songs take shape',
      '4人のリーダーの挨拶からパート選びへ  どのチームの曲でその声に出会えるか、探してみてください'],
    stops:['leader-message','parts','showcase-recap']
  },
  assemble24:{
    intro:['먼저 뮤비를 한 번 보고 촬영장으로 돌아가 보세요  아까 그냥 지나친 표정 하나가 오래 남을지도 몰라요',
      'Start with the music video, then go back to the set  You might catch an expression you missed the first time',
      'まずMVを見てから撮影現場に戻ってみてください  見過ごしていた一瞬の表情が心に残るかもしれません'],
    stops:['girls-never-die','mv-shoot','comments']
  },
  andless:{
    intro:['서울에서 이틀 내내 같은 무대를 기다려도 마지막에 부르고 싶은 곡은 달랐어요  두 밤의 앙코르를 나란히 펼쳐 봐요',
      'What would you ask them to sing one last time? Put both Seoul encore votes side by side, then revisit the next day with HaYeon and ChaeWon',
      '最後にもう一曲だけ聴けるなら何を選びますか？  ソウルの二夜のアンコール投票を並べてみましょう'],
    stops:['encore-1','encore-2-last','hayeon-chaewon']
  }
}
const notes:Record<string,Lines>={
  'gravity-announcement':['아직 조합이 정해지기 전이에요  이때 상상한 여섯 명과 지금의 팀은 얼마나 닮았나요?',
    'Before the lineups were set, which six would you have put together?', 'メンバーが決まる前のこの時、あなたなら誰と誰を組ませますか？'],
  'leader-message':['네 팀이 처음 인사를 건네요  가장 기억에 남는 리더의 목소리를 다음 파트 선택 영상에서 찾아보세요',
    'Pick out one voice in these greetings and listen for her again when the leaders choose parts', '挨拶で気になった声を、次のパート選びでも探してみてください'],
  'parts':['평소 좋아하던 파트가 여기선 아직 누군가의 선택을 기다리고 있어요',
    'The part you love was once waiting here for someone to choose it', 'いつも好きで聴いているパートも、この時はまだ誰かに選ばれる前です'],
  'beyond-beauty':['평소 가장 좋아한 팀부터 듣고 오늘은 낯선 팀의 영상도 한 편 골라 봐요',
    'Start with your favourite unit, then try one you rarely watch', '好きなチームの次は、普段あまり見ないチームの映像も一本どうぞ'],
  'showcase-recap':['처음의 네 리더를 떠올리며 발매를 맞은 멤버들의 얼굴을 한 번 더 봐요',
    'Remember those first four greetings as you see the members celebrate the release', 'リーダーたちの最初の挨拶を思い出しながら、発売を迎えたみんなの表情を見てみてください'],
  'hayeon-angel':['여럿이 함께 선 무대에서 하연이를 찾았다면 이번엔 한 사람에게만 시선을 두고 봐요',
    'After following HaYeon in the group, here’s a moment just for her', 'みんなの中でハヨンを見つけたら、今度はひとりに注目してみてください'],
  'chaewon-short':['긴 활동기를 다 돌아본 뒤 채원이의 짧은 영상 한 편으로 오늘의 마지막 장을 덮어 봐요',
    'Close out this long season with one small moment from ChaeWon', '長い活動期の最後に、チェウォンの短い映像をどうぞ'],
  'vote-reaction':['결과를 이미 아는 지금 보면 이때의 설렘이 더 잘 보여요',
    'Knowing the result makes the anticipation on that first day even sweeter', '結果を知っている今だからこそ、初日のわくわくが伝わります'],
  'title-vote':['결선에 남은 두 곡은 Too Hot과 Girls Never Die였어요  그날의 WAV였다면 어느 쪽을 골랐을까요?',
    'Too Hot or Girls Never Die? Imagine casting your vote on the day of the final', '決選に残ったのはToo HotとGirls Never Die  あの日ならどちらを選びますか？'],
  jacket:['표지에서 눈에 들어온 멤버를 먼저 찾고 촬영장에서의 표정과 비교해 보세요',
    'Pick a face on the sleeve, then look for the same member at the shoot', 'ジャケットで目を引いたメンバーを撮影現場でも探してみてください'],
  'mv-shoot':['다시 보고 싶은 장면 하나를 고른 뒤 완성된 뮤비에서 같은 순간을 찾아보세요',
    'Choose a moment on set and find it again in the finished video', '撮影中の気になる一瞬を、完成したMVでも探してみてください'],
  album:['처음으로 스물넷의 이름이 한 앨범에 모인 날이에요  타이틀곡 다음으로 자주 들은 곡도 기억나나요?',
    'The first album with all 24 names together  Which track besides the single did you keep coming back to?', '初めて24人の名前がひとつのアルバムに  タイトル曲のほかに何度も聴いた曲はありますか？'],
  'girls-never-die':['처음 눈에 들어온 멤버가 있나요? 그 얼굴을 기억한 채로 재킷 촬영 날도 함께 봐요',
    'Who caught your eye first? Look for her again at the album cover shoot', '最初に目がいったのは誰ですか？  ジャケット撮影の日にも会いにいきましょう'],
  comments:['공개 2주 뒤에는 멤버들이 WAV의 글을 읽었어요  그때 남기고 싶었던 한마디가 있나요?',
    'Two weeks later, the members read messages from WAV  What would you have written?', '公開から2週間後、メンバーがWAVの言葉を読みました  あなたなら何を伝えますか？'],
  outfit:['서울에서 첫 곡이 시작되기 전부터 WAV의 선택이 무대에 닿아 있었어요',
    'WAV had a hand in the Seoul opening even before the first song began', 'ソウル公演の一曲目が始まる前からWAVの選択がステージに届いていました'],
  'seoul-1':['공연 공지를 열어 첫날의 약속을 다시 읽고 그날 WAV가 고른 앙코르로 넘어가 봐요',
    'Read the original announcement, then see which encore WAV chose for opening night', '最初の告知を開いたら、初日のアンコール投票へ進んでみてください'],
  'encore-1':['첫날의 선택을 기억해 두세요  회차 비교에서 두 번째 밤과 한눈에 볼 수 있어요',
    'Hold on to this choice and compare it with the second night in the show comparison', '初日の選択を覚えておいて、公演比較で二日目と見比べてみましょう'],
  'seoul-2':['둘째 날 앙코르 투표는 두 번 열렸어요  두 기록을 따로 남겨 두었어요',
    'Night two had two rounds of encore voting  Both are preserved separately', '二日目のアンコール投票は2回  それぞれの記録を残しています'],
  'encore-2-first':['처음 고른 곡이 한 번 더 뽑혔을까요? 바로 다음 기록이 두 번째 투표예요',
    'Did the first pick win again? The next entry has the second round', '一度選ばれた曲はもう一度選ばれたでしょうか？  次は2回目の投票です'],
  'encore-2-last':['두 기록에 같은 제목이 남아 있어요  같은 날 열린 두 번의 투표에서 모두 선택받은 곡이에요',
    'One song appears twice because it won both rounds on the same night', '同じ題名が並ぶのは、その夜の2回の投票で同じ曲が選ばれたからです'],
  'hayeon-chaewon':['서울 이틀이 끝난 다음 날이에요  하연이와 채원이의 영상으로 그 여운을 조금 더 붙잡아 봐요',
    'Stay in Seoul a little longer with HaYeon and ChaeWon on the day after the shows', 'ソウル公演の翌日、ハヨンとチェウォンの映像でもう少しだけ余韻に浸りましょう'],
  'andless-release':['공연을 기다리던 9월부터 여기까지 왔어요  이제 공식 영상과 발매 라이브가 남았어요',
    'From the September build-up to release day  The official video and launch live are next', '9月からたどってきた発売日  次は公式映像と発売ライブです'],
  'andless-mv':['영상이 끝나면 같은 날 공개된 라이브에서 멤버들의 이야기도 들어 보세요',
    'After the video, listen to the members on the live from the same day', '見終わったら同じ日のライブでメンバーの話も聞いてみてください'],
  'andless-live':['서울의 첫날부터 떠올리며 발매를 맞은 멤버들의 목소리로 마무리해요',
    'Think back to opening night in Seoul as you finish with the members on release day', 'ソウル初日を思い出しながら、発売日のメンバーの声で締めくくりましょう']
}
export function linerNote(edition:EraEdition,row:EraRecord) {
  if(row.note)return null
  const line=notes[row.id]
  if(line)return L(...line)
  if(edition.id!=='msnz'||!row.unit)return null
  if(row.kind==='stage')return L('곡을 결정하던 날의 투표 기록도 함께 보세요  지금 보는 이 무대의 시작을 만날 수 있어요',
    'Pair this with the song vote to see where the performance began','楽曲投票の記録と一緒に見ると、このステージの始まりに出会えます')
  if(row.kind==='gravity'&&row.id.endsWith('-lineup'))return L('첫날의 후보와 최종 멤버는 달라요  디멘션 보기에서 여섯 명의 이름을 확인해 보세요',
    'These are the first-day candidates  Open the Dimension to see the final six','ここに並ぶのは初日の候補です  ディメンションで最終メンバー6人を確認できます')
  if(row.kind==='gravity')return L('그날 WAV가 고른 곡이 어떤 무대로 이어졌는지 발매일의 영상에서 만나 봐요',
    'See how this choice turned into a performance in the release-day video','WAVが選んだ曲がどんなステージになったか、発売日の映像で確認しましょう')
  return null
}
