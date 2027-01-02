import {L,num} from '../os/common'
import {href} from '../../app/routes'
import type {Scope204} from './backup204'
import './backup204.css'

export function FileCounts204({scope}:{scope:Scope204}){
  const groups=[
    [L('최애','Favorites','推し'),scope.favorites],
    [L('Objekt 종류','Objekt types','Objekt 種類'),scope.kinds],
    [L('소장 장수','Total copies','所持枚数'),scope.copies],
    [L('위시','Wishlist','希望'),scope.wish],
    [L('시청 완료','Watched','視聴済み'),scope.watched],
    [L('보관 영상','Saved videos','保存した動画'),scope.saved],
    [L('관람 도장','Stamps','スタンプ'),scope.stamps],
    [L('관람권','Tickets','チケット'),scope.tickets],
    [L('활동기','Eras','活動記録'),scope.eras],
    [L('책장 기록','Book records','本棚の記録'),scope.books],
    [L('월간 기록','Months','月別記録'),scope.months],
    [L('공연 순간','Concert moments','ライブの瞬間'),scope.moments],
    [L('전시 즐겨찾기','Exhibit bookmarks','展示のお気に入り'),scope.bookmarks],
    [L('방 배치','Room layout','部屋の配置'),scope.room],
    [L('조명 설정','Lighting','照明'),scope.lights],
    [L('실물 소장품','Keepsakes','グッズ'),scope.items],
    [L('미래 편지','Letters','手紙'),scope.letters],
  ] as const
  return <div className="counts204">
    <dl>{groups.map(([label,n])=><div key={label}><dt>{label}</dt><dd>{n===null?L('미포함','Absent','対象外'):num(n)}</dd></div>)}</dl>
    <small>{L('0은 빈 목록이고 미포함은 파일에서 해당 항목을 찾지 못한 경우예요',
      'Zero means empty. Absent means the file has no such field.',
      '0は空の項目、対象外はファイルに項目がない場合です')}</small>
  </div>
}

export function ScopeGuide204(){
  return <details className="guide204">
    <summary>{L('기기를 바꾸기 전 따로 챙길 기록','What to transfer separately','機種変更前に別途保存する記録')}</summary>
    <dl>
      <div><dt>{L('기본 JSON','Local JSON','標準 JSON')}</dt>
        <dd>{L('최애, 소장, 영상 기록과 함께 HAUS 책갈피와 메모, 월간 화보, 공연 순간, 방 설정, 소장품과 편지를 확인하세요',
          'Check your favorites, collection, video records, HAUS bookmarks and notes, monthly issues, concert moments, room settings, keepsakes and letters.',
          '推し、所持、視聴記録、HAUSのしおりとメモ、月刊誌、ライブの瞬間、部屋の設定、グッズと手紙を確認してください')}</dd></div>
      <div><dt>{L('공연 일기와 사진','Diary and photos','公演日記と写真')}</dt>
        <dd>{L('기본 JSON에서 제외돼요. 공연 일기에서 ‘일기 한 편 옮기기’로 한 편씩 저장하세요. 사진도 필요하면 ‘원본 사진 포함’을 선택하세요. 일기 파일에는 좌석과 메모가 담겨요',
          'Excluded from local JSON. Open Transfer a diary entry and save each entry separately. Select Include original photos if needed. The diary file contains seats and notes.',
          '標準 JSONの対象外です。公演日記で「日記を移す」から各日記を保存し、必要なら「元の写真を含める」を選んでください。日記には座席とメモも含まれます')}
          <a href={href('my','memories')}>{L('일기 옮기기','Transfer my diary','日記の移行')}</a></dd></div>
      <div><dt>MY FOUR</dt>
        <dd>{L('상영표는 별도로 보관돼요. 기본 JSON으로 옮겨진다고 확인되지 않았으니 상영표를 열어 순서와 선택한 영상을 따로 적어 두세요',
          'Tickets are stored separately. Transfer through local JSON is unverified. Keep a separate record of your lineup and selected videos.',
          '上映表は別に保存されます。標準 JSONでの移行は未確認です。並び順と選択した動画を別途控えてください')}
          <a href="./My-Four.html">{L('상영표 확인','Check my program','上映表の確認')}</a></dd></div>
      <div><dt>{L('계정 동기화','Account sync','アカウント同期')}</dt>
        <dd>{L('직접 동기화한 MY WAV 기본 기록만 해당돼요. 개인 메모, 자막, 저장 방송, 재생 위치, 전시 초안은 포함되지 않아요. 계정의 실제 저장 여부는 여기서 확인하지 않아요',
          'Manual MY WAV sync excludes private notes, subtitles, saved shows, playback positions and exhibit drafts. This page does not check remote data.',
          '手動で同期したMY WAVの基本記録が対象です。個人メモ、字幕、保存した番組、再生位置、展示の下書きは対象外です。ここではサーバーの保存状況を確認しません')}
          <a href={href('home','os',{},'account')}>{L('동기화 설정 열기','Open sync settings','同期設定を開く')}</a></dd></div>
      <div><dt>{L('기타 기기 자료','Other local files','その他の端末内ファイル')}</dt>
        <dd>{L('음원과 개인 사진 원본은 기본 JSON에 담기지 않아요. 직접 보관한 원본은 기기 파일이나 갤러리에서 옮겨 주세요',
          'Local JSON excludes original photos and audio. Transfer your own originals from your files or gallery.',
          '音源と個人写真の原本は標準 JSONに含まれません。端末のファイルやギャラリーから移してください')}</dd></div>
    </dl>
  </details>
}
