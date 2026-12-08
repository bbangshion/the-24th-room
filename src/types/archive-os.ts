export const archiveOsSchema = 1
export const myWavStorageKey = 'the-24th-room:platform:2'

declare const brand: unique symbol
type Tagged<T, Name extends string> = T & { readonly [brand]: Name }
type NonEmpty<T> = readonly [T, ...T[]]
type Sparse<K extends PropertyKey, V> = Readonly<Partial<Record<K, V>>>

export type Locale = 'ko' | 'en' | 'ja'
export type Domain = 'home' | 'exhibition' | 'members' | 'archive' | 'objekt' | 'media' | 'lab' | 'my'
type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
export type MemberId = `S0${Exclude<Digit, 0>}` | `S1${Digit}` | `S2${0 | 1 | 2 | 3 | 4}`
export type Id<K extends string> = K extends 'member' | 'room' ? MemberId : Tagged<string, `id:${K}`>
export type IsoDay = Tagged<string, 'iso-day'>
export type IsoInstant = Tagged<string, 'iso-instant'>
export type HttpsUrl = Tagged<`https://${string}`, 'public-https-url'>
export type AssetPath = Tagged<string, 'base-relative-path'>
export type Sha256 = Tagged<string, 'sha256'>
export type Count = Tagged<number, 'nonnegative-safe-int'>
export type PositiveCount = Count & { readonly positive: true }
export type SignedCount = Tagged<number, 'signed-safe-int'>
export type Ratio = Tagged<number, 'ratio-0-to-1'>
export type UintString = Tagged<string, 'unsigned-decimal-integer'>

export interface Text {
  readonly original: string
  readonly language: Locale | 'und'
  readonly translations?: Sparse<Locale, string>
}

export interface WindowRange {
  readonly from: IsoInstant
  readonly toExclusive: IsoInstant
}

export interface Evidence {
  readonly sourceId: Id<'source'>
  readonly publicUrl: HttpsUrl
  readonly verifiedAt: IsoInstant
}

export interface Source {
  readonly id: Id<'source'>
  readonly name: string
  readonly homepage: HttpsUrl
  readonly kind: 'official' | 'editorial' | 'public-ledger' | 'licensed-provider'
}

export type UnavailableReason = 'not-collected' | 'upstream-failed' | 'empty-response' | 'unverified' |
  'coverage-gap' | 'permission-required' | 'expired' | 'removed'

export type Observed<T> = {
  readonly status: 'available'
  readonly value: T
  readonly observedAt: IsoInstant
  readonly freshUntil: IsoInstant
  readonly serveUntil: IsoInstant | null
  readonly coverage: 'complete' | 'partial'
  readonly refresh: { readonly status: 'current' } | {
    readonly status: 'retained'
    readonly failedAt: IsoInstant
    readonly reason: UnavailableReason
  }
} | {
  readonly status: 'unavailable'
  readonly reason: UnavailableReason
  readonly checkedAt: IsoInstant | null
}

interface Row<K extends string> {
  readonly id: Id<K>
  readonly evidence: NonEmpty<Evidence>
  readonly firstIndexedAt: IsoInstant
  readonly revisedAt: IsoInstant
}

interface NamedRow<K extends string> extends Row<K> { readonly title: Text }

type StaticAsset = { readonly storage: 'pages'; readonly path: AssetPath }
type ProviderImage = { readonly storage: 'provider'; readonly url: HttpsUrl; readonly expiresAt: IsoInstant | null }

export interface R2Asset<K extends 'image' | 'video' | 'captions' | 'audio'> {
  readonly storage: 'r2'
  readonly key: AssetPath
  readonly sha256: Sha256
  readonly bytes: PositiveCount
  readonly rights: {
    readonly reference: Id<'media-grant'>
    readonly scope: K
    readonly basis: 'owned' | 'licensed'
    readonly validUntil: IsoInstant | null
  } & (K extends 'video' ? { readonly soundtrack: 'cleared' | 'silent' } : unknown)
}

export interface Picture {
  readonly alt: Text
  readonly credit: string | null
  readonly variants: NonEmpty<{
    readonly role: 'thumbnail' | 'display' | 'original'
    readonly file: StaticAsset | R2Asset<'image'> | ProviderImage
    readonly format: 'avif' | 'webp' | 'jpeg' | 'png'
    readonly width: PositiveCount
    readonly height: PositiveCount
  }>
}

export type ExternalPlayback = {
  readonly mode: 'embed'
  readonly provider: 'youtube' | 'instagram'
  readonly postKey: string
  readonly canonicalUrl: HttpsUrl
} | { readonly mode: 'link'; readonly canonicalUrl: HttpsUrl }

export interface NativePlayback {
  readonly mode: 'native'
  readonly sources: NonEmpty<{
    readonly file: R2Asset<'video'>
    readonly mime: 'video/mp4' | 'video/webm'
    readonly width: PositiveCount
    readonly height: PositiveCount
  }>
  readonly captions: readonly {
    readonly locale: Locale
    readonly file: StaticAsset | R2Asset<'captions'>
  }[]
  readonly fallback: ExternalPlayback
}

export interface Clip {
  readonly poster: Picture | null
  readonly durationMs: PositiveCount | null
  readonly playback: NativePlayback | ExternalPlayback
}

export interface Member extends Row<'member'> {
  readonly stageName: Text
  readonly fullName: Text
  readonly biography: Text | null
  readonly birthday: IsoDay | null
  readonly revealedOn: IsoDay | null
  readonly representativeColor: string | null
  readonly representative: Text | null
  readonly portrait: Picture | null
  readonly officialProfile: HttpsUrl | null
  readonly personalArchive: HttpsUrl | null
}

export interface Dimension extends NamedRow<'dimension'> {
  readonly formation: 'full-group' | 'unit' | 'project'
  readonly lineup: NonEmpty<MemberId>
  readonly startedOn: IsoDay | null
  readonly endedOn: IsoDay | null
  readonly predecessorIds: readonly Id<'dimension'>[]
  readonly description: Text | null
}

export interface Haus extends NamedRow<'haus'> {
  readonly stays: readonly { readonly memberId: MemberId; readonly enteredOn: IsoDay; readonly leftOn: IsoDay | null }[]
}

export interface Season extends NamedRow<'season'> {
  readonly code: string
  readonly openedOn: IsoDay | null
  readonly closedOn: IsoDay | null
}

export type EventDate = { readonly precision: 'day'; readonly day: IsoDay } |
  { readonly precision: 'instant'; readonly startsAt: IsoInstant; readonly endsAt: IsoInstant | null }

export interface Activity extends NamedRow<'activity'> {
  readonly category: 'comeback' | 'release' | 'tour' | 'broadcast' | 'award' | 'event' | 'milestone' |
    'haus-entry' | 'objekt' | 'photo' | 'birthday' | 'notice'
  readonly schedule: EventDate
  readonly status: 'announced' | 'confirmed' | 'cancelled' | 'postponed'
  readonly memberIds: readonly MemberId[]
  readonly related: readonly EntityRef[]
  readonly description: Text | null
}

export interface Gravity extends NamedRow<'gravity'> {
  readonly category: 'grand' | 'event'
  readonly subject: Text
  readonly openedAt: IsoInstant | null
  readonly closedAt: IsoInstant | null
  readonly status: 'scheduled' | 'open' | 'closed' | 'cancelled'
  readonly options: NonEmpty<{
    readonly id: Id<'gravity-option'>
    readonly title: Text
    readonly memberIds: readonly MemberId[]
    readonly votesComo: UintString | null
  }>
  readonly result: Text | null
  readonly winningOptionIds: readonly Id<'gravity-option'>[]
  readonly related: readonly EntityRef<'dimension' | 'track' | 'activity'>[]
}

export interface Release extends NamedRow<'release'> {
  readonly artist: Text
  readonly format: 'album' | 'ep' | 'single' | 'ost' | 'other'
  readonly date: EventDate | null
  readonly dimensionId: Id<'dimension'> | null
  readonly memberIds: readonly MemberId[]
  readonly cover: Picture | null
  readonly trackIds: readonly Id<'track'>[]
  readonly listenLinks: readonly HttpsUrl[]
}

export interface Track extends NamedRow<'track'> {
  readonly releaseId: Id<'release'>
  readonly number: PositiveCount
  readonly isTitleTrack: boolean
  readonly memberIds: readonly MemberId[]
  readonly credits: readonly { readonly name: Text; readonly roles: NonEmpty<Text>; readonly memberId: MemberId | null }[]
  readonly mvId: Id<'video'> | null
}

export type Appearance = { readonly memberId: MemberId; readonly certainty: 'confirmed'; readonly evidence: Evidence } |
  { readonly memberId: MemberId; readonly certainty: 'tagged' }

export interface Photo extends NamedRow<'photo'> {
  readonly publishedOn: IsoDay | null
  readonly image: Picture | null
  readonly appearances: readonly Appearance[]
  readonly related: readonly EntityRef<'activity' | 'dimension' | 'instagram'>[]
}

export interface Objekt extends NamedRow<'objekt'> {
  readonly seasonId: Id<'season'>
  readonly memberIds: NonEmpty<MemberId>
  readonly editionCode: string
  readonly class: { readonly foil: 'first' | 'special' | 'double' | 'premier' | 'other'; readonly sourceLabel: string }
  readonly issuedOn: IsoDay | null
  readonly announcedSupply: Count | null
  readonly front: Picture | null
  readonly back: Picture | null
  readonly alternate: Picture | null
}

export interface Video extends NamedRow<'video'> {
  readonly category: 'signal' | 'stage' | 'fancam' | 'official' | 'fan' | 'teaser' | 'mv'
  readonly series: 'signal' | 'signal-live' | 'badge-war' | 'other' | null
  readonly publisher: string
  readonly official: boolean
  readonly publishedAt: EventDate | null
  readonly media: Clip
  readonly appearances: readonly Appearance[]
  readonly related: readonly EntityRef<'activity' | 'dimension' | 'track'>[]
}

type CarouselItem = { readonly type: 'image'; readonly image: Picture } |
  { readonly type: 'video'; readonly media: Clip }

interface InstagramBase extends Row<'instagram'> {
  readonly account: 'triplescosmos'
  readonly shortcode: string
  readonly permalink: HttpsUrl
  readonly publishedAt: EventDate
  readonly caption: Text | null
  readonly appearances: readonly Appearance[]
  readonly collection: 'meta' | 'editorial-backfill'
}

export type Reel = InstagramBase & { readonly format: 'reel'; readonly media: Clip }
export type Instagram = Reel |
  (InstagramBase & { readonly format: 'video'; readonly media: Clip }) |
  (InstagramBase & { readonly format: 'photo'; readonly image: Picture | null }) |
  (InstagramBase & { readonly format: 'carousel'; readonly items: readonly CarouselItem[] })

export interface Room extends NamedRow<'room'> {
  readonly accent: string
  readonly material: Text | null
  readonly curatorNote: Text
  readonly objects: readonly EntityRef<'photo' | 'objekt' | 'video' | 'instagram'>[]
  readonly related: readonly EntityRef<'activity' | 'exhibition'>[]
}

export interface Exhibition extends NamedRow<'exhibition'> {
  readonly format: '24th-room' | 'group-portraits' | 'member-portraits' | 'living-museum' | 'objekt-museum' | 'theme' | 'gallery'
  readonly description: Text
  readonly cover: Picture | null
  readonly entries: readonly EntityRef<'room' | 'photo' | 'objekt' | 'video' | 'instagram' | 'curation'>[]
  readonly records: readonly EntityRef<'activity' | 'update'>[]
}

export interface Curation extends NamedRow<'curation'> {
  readonly description: Text
  readonly author: string
  readonly memberIds: readonly MemberId[]
  readonly entries: readonly EntityRef[]
}

export interface Update extends NamedRow<'update'> {
  readonly category: 'news' | 'notice' | 'release-note' | 'content-sync' | 'weekly'
  readonly publishedAt: EventDate
  readonly body: Text
  readonly related: readonly EntityRef[]
}

export interface Entities {
  member: Member; dimension: Dimension; haus: Haus; season: Season; activity: Activity; gravity: Gravity
  release: Release; track: Track; photo: Photo; objekt: Objekt; video: Video; instagram: Instagram
  room: Room; exhibition: Exhibition; curation: Curation; update: Update
}

export type EntityKind = keyof Entities
export type EntityRef<K extends EntityKind = EntityKind> = {
  [P in K]: { readonly kind: P; readonly id: Id<P> }
}[K]

export interface Sample<T> {
  readonly at: IsoInstant
  readonly value: T
  readonly sourceId: Id<'source'>
}

export type VideoViews = { readonly videoId: Id<'video'>; readonly unit: 'views' } & (
  { readonly mode: 'observed'; readonly latest: Sample<Count> } |
  { readonly mode: 'approved-history'; readonly latest: Sample<Count>; readonly policyRef: Id<'metric-policy'>;
    readonly history: NonEmpty<Sample<Count>>; readonly change: SignedCount | null }
)

export type MusicTrend = { readonly trackId: Id<'track'>; readonly label: string; readonly period: WindowRange } & (
  { readonly unit: 'rank'; readonly points: NonEmpty<Sample<PositiveCount>> } |
  { readonly unit: 'streams'; readonly points: NonEmpty<Sample<Count>> }
)

export interface LivePulse {
  readonly mv: Observed<readonly VideoViews[]>
  readonly music: Observed<readonly MusicTrend[]>
  readonly newToday: {
    readonly day: IsoDay
    readonly timeZone: 'Asia/Seoul'
    readonly total: Count
    readonly byKind: Readonly<Record<EntityKind, Count>>
  }
}

export interface MemberMomentum {
  readonly memberId: MemberId
  readonly method: 'verified-appearances-v1'
  readonly period: WindowRange
  readonly current: { readonly total: Count; readonly videos: Count; readonly signal: Count;
    readonly officialPosts: Count; readonly activities: Count }
  readonly comparison: { readonly period: WindowRange; readonly total: Count; readonly change: SignedCount } | null
  readonly evidence: readonly EntityRef<'video' | 'instagram' | 'activity'>[]
}

interface LedgerEvent {
  readonly id: Id<'ledger-event'>
  readonly objektId: Id<'objekt'>
  readonly chainId: string
  readonly contract: string
  readonly tokenId: UintString
  readonly transactionHash: string
  readonly logIndex: Count
  readonly batchIndex: Count
  readonly blockNumber: UintString
  readonly blockHash: string
  readonly occurredAt: IsoInstant
  readonly quantity: PositiveCount
  readonly finality: 'pending' | 'finalized'
  readonly evidence: Evidence
}

export type Mint = LedgerEvent & { readonly type: 'mint' }
export type Settlement = LedgerEvent & {
  readonly type: 'settlement'
  readonly settlementType: 'sale' | 'swap'
  readonly venue: string
  readonly payment: { readonly assetId: string; readonly raw: UintString; readonly decimals: Count } | null
}

export interface Market {
  readonly period: WindowRange
  readonly mints: Observed<readonly Mint[]>
  readonly settlements: Observed<readonly Settlement[]>
  readonly activity: Observed<{ readonly mintUnits: Count; readonly settledEvents: Count; readonly settledUnits: Count }>
  readonly popular: Observed<{
    readonly method: 'finalized-settlement-units-v1'
    readonly items: readonly { readonly rank: 1 | 2 | 3 | 4 | 5; readonly objektId: Id<'objekt'>; readonly units: Count }[]
  }>
}

export interface Supply {
  readonly objektId: Id<'objekt'>
  readonly known: Observed<{
    readonly minted: Count
    readonly burned: Count
    readonly circulating: Count
    readonly evidence: Evidence
  }>
}

export interface Rarity {
  readonly objektId: Id<'objekt'>
  readonly seasonId: Id<'season'>
  readonly method: 'within-season-circulating-supply-v1'
  readonly rank: PositiveCount
  readonly population: PositiveCount
  readonly circulating: Count
}

export interface HomeView {
  readonly latestNews: readonly Id<'update'>[]
  readonly notices: readonly Id<'update'>[]
  readonly releaseLog: readonly Id<'update'>[]
  readonly recentlyIndexed: readonly EntityRef[]
  readonly featured: readonly EntityRef[]
  readonly shortcuts: readonly Domain[]
  readonly totals: Readonly<Record<EntityKind, Count>>
  readonly countdown: { readonly activityId: Id<'activity'>; readonly startsAt: IsoInstant } | null
  readonly livePulse: {
    readonly mvIds: readonly Id<'video'>[]
    readonly trackIds: readonly Id<'track'>[]
    readonly newToday: LivePulse['newToday']
  }
}

export interface ExhibitionView {
  readonly mainExhibitionId: Id<'exhibition'>
  readonly roomOrder: readonly MemberId[]
  readonly exhibitions: readonly Id<'exhibition'>[]
  readonly curations: readonly Id<'curation'>[]
  readonly personalSpace: 'my'
}

export interface MembersView { readonly roster: readonly MemberId[] }

export interface MemberDetail {
  readonly memberId: MemberId
  readonly appearances: readonly EntityRef<'photo' | 'video' | 'instagram'>[]
  readonly activities: readonly Id<'activity'>[]
  readonly releases: readonly Id<'release'>[]
  readonly dimensions: readonly Id<'dimension'>[]
  readonly objekts: readonly Id<'objekt'>[]
  readonly signal: readonly Id<'video'>[]
  readonly relationships: readonly {
    readonly memberId: MemberId
    readonly evidence: NonEmpty<EntityRef<'dimension' | 'activity' | 'video' | 'gravity'>>
  }[]
  readonly momentum: Observed<MemberMomentum>
}

export interface WavArchiveView {
  readonly timeline: readonly Id<'activity'>[]
  readonly dimensionTimeTree: readonly Id<'dimension'>[]
  readonly dna: Network
  readonly gravity: readonly Id<'gravity'>[]
  readonly hausChronicle: readonly Id<'haus'>[]
  readonly discography: readonly Id<'release'>[]
  readonly music: readonly Id<'track'>[]
  readonly weekly: readonly Id<'update'>[]
  readonly schedule: readonly Id<'activity'>[]
  readonly biasCurator: readonly Id<'curation'>[]
  readonly linkedDomains: readonly ('members' | 'objekt' | 'media' | 'lab' | 'my')[]
}

export interface ObjektFilter {
  readonly memberIds: readonly MemberId[]
  readonly seasonIds: readonly Id<'season'>[]
  readonly classes: readonly Objekt['class']['foil'][]
  readonly search: string
}

export interface ObjektUniverseView {
  readonly seasons: readonly Id<'season'>[]
  readonly total: Count
  readonly issuance: readonly {
    readonly seasonId: Id<'season'>
    readonly memberId: MemberId | null
    readonly editions: Count
    readonly issuedUnits: Observed<Count>
  }[]
  readonly market: Pick<Market, 'period' | 'activity' | 'popular'>
}

export interface MediaFilter {
  readonly members: readonly MemberId[]
  readonly period: WindowRange | null
  readonly categories: readonly Video['category'][]
  readonly series: readonly NonNullable<Video['series']>[]
  readonly officialOnly: boolean
  readonly appearance: 'confirmed' | 'all'
}

export interface MediaView {
  readonly featured: readonly EntityRef<'video' | 'instagram'>[]
  readonly latestSignalIds: readonly Id<'video'>[]
  readonly syncLog: readonly Id<'update'>[]
  readonly latestViews: readonly Id<'video'>[]
  readonly memberActivity: readonly MemberId[]
  readonly instagram: Observed<{
    readonly latestIds: readonly Id<'instagram'>[]
    readonly coverage: readonly { readonly period: WindowRange; readonly count: Count; readonly status: 'verified' | 'partial' }[]
    readonly reelIds: readonly Id<'instagram'>[]
  }>
}

export interface ReelFilter {
  readonly members: readonly MemberId[]
  readonly period: WindowRange | null
  readonly text: string
  readonly appearance: 'confirmed' | 'all'
}

export interface ReelPage {
  readonly items: readonly Reel[]
  readonly next: Id<'cursor'> | null
}

type NetworkRef = EntityRef<'member' | 'dimension' | 'haus' | 'gravity' | 'objekt' | 'video' | 'release'>

export interface Network {
  readonly nodes: readonly NetworkRef[]
  readonly edges: readonly {
    readonly from: NetworkRef
    readonly to: NetworkRef
    readonly relationship: 'lineup' | 'co-appearance' | 'housemate' | 'vote' | 'release' | 'edition'
    readonly evidence: NonEmpty<EntityRef>
  }[]
}

export interface LabQuery {
  readonly subject: 'gravity' | 'objekt' | 'signal' | 'dimension' | 'member' | 'activity'
  readonly groupBy: 'day' | 'month' | 'member' | 'season' | 'dimension'
  readonly memberIds: readonly MemberId[]
  readonly seasonIds: readonly Id<'season'>[]
  readonly dimensionIds: readonly Id<'dimension'>[]
  readonly period: WindowRange | null
}

export interface LabResult {
  readonly query: LabQuery
  readonly coverage: 'complete' | 'partial'
  readonly rows: readonly ({
    readonly key: string
    readonly label: Text
    readonly related: readonly EntityRef[]
  } & ({ readonly metric: 'votes-como'; readonly value: UintString | null } |
    { readonly metric: 'records' | 'issued-units' | 'appearances'; readonly value: Count | null }))[]
  readonly series: readonly ({ readonly label: Text } & (
    { readonly metric: 'votes-como'; readonly points: readonly Sample<UintString>[] } |
    { readonly metric: 'records' | 'issued-units' | 'appearances'; readonly points: readonly Sample<Count>[] }
  ))[]
}

export interface WavLabView {
  readonly reports: readonly LabResult[]
  readonly cosmos: Network
  readonly history: readonly Id<'update'>[]
}

export interface Holding {
  readonly quantity: PositiveCount
  readonly offerQuantity: Count
  readonly addedOn: IsoDay
}

export interface Wish { readonly quantity: PositiveCount; readonly addedOn: IsoDay }

export interface ObjektCollection {
  readonly owned: Sparse<Id<'objekt'>, Holding>
  readonly wish: Sparse<Id<'objekt'>, Wish>
}

export interface PersonalExhibition {
  readonly id: Id<'personal-exhibition'>
  readonly title: string
  readonly introduction: string
  readonly stops: readonly { readonly members: readonly [MemberId] | readonly [MemberId, MemberId] }[]
  readonly artworks: readonly EntityRef<'objekt' | 'photo' | 'video' | 'instagram'>[]
  readonly paper: 'linen' | 'graphite' | 'umber'
  readonly musicRoomId: MemberId | null
}

export interface MyWavState {
  readonly profile: { readonly nickname: string; readonly joinedOn: IsoDay | null; readonly biasIds: readonly MemberId[] }
  readonly settings: {
    readonly locale: Locale
    readonly theme: 'dark' | 'light'
    readonly motion: 'system' | 'reduce'
    readonly audio: {
      readonly hidden: boolean
      readonly instrumentalId: string | null
      readonly mix: Readonly<Record<'pad' | 'crackle' | 'rain' | 'reverb', Ratio>>
    }
  }
  readonly collection: ObjektCollection
  readonly saved: readonly { readonly target: EntityRef; readonly addedOn: IsoDay }[]
  readonly watched: readonly { readonly target: EntityRef<'video' | 'instagram'>; readonly day: IsoDay }[]
  readonly stamps: Sparse<MemberId, IsoDay>
  readonly lastRoom: MemberId | null
  readonly tickets: readonly { readonly id: Id<'ticket'>; readonly nickname: string; readonly day: IsoDay;
    readonly roomId: MemberId | null; readonly visits: Count }[]
  readonly worldCupWinners: readonly { readonly objektId: Id<'objekt'>; readonly day: IsoDay }[]
  readonly eraProgress: Sparse<string, { readonly last: string; readonly updatedAt: IsoInstant; readonly seen: readonly string[] }>
  readonly exhibitions: readonly PersonalExhibition[]
  readonly engravings: Sparse<Id<'objekt'>, { readonly stamp: 'none' | 'Archive' | 'Keep' | 'Trade'; readonly memo: string }>
}

export interface MyWavDashboard {
  readonly counts: { readonly uniqueObjekts: Count; readonly totalCopies: Count; readonly duplicates: Count;
    readonly wished: Count; readonly saved: Count; readonly watched: Count; readonly visitedRooms: Count }
  readonly recommendations: readonly EntityRef[]
  readonly rarity: Observed<readonly Rarity[]>
  readonly storage: 'persisted' | 'session-only' | 'recovery-required'
}

export interface MyWavRecord {
  readonly version: 2
  readonly revision: Count
  readonly modifiedAt: IsoInstant
  readonly lastOperation: Id<'local-operation'> | null
  readonly state: MyWavState
}

export type MyWavBackup = {
  readonly app: 'the-24th-room'
  readonly version: 2
  readonly exportedAt: IsoInstant
} & ({ readonly scope: 'my-wav'; readonly data: MyWavState } |
  { readonly scope: 'objekt-collection'; readonly data: ObjektCollection })

export type MyWavCommand = {
  readonly operationId: Id<'local-operation'>
  readonly expectedRevision: Count
} & ({ readonly type: 'set-holding'; readonly objektId: Id<'objekt'>; readonly value: Holding | null } |
  { readonly type: 'set-wish'; readonly objektId: Id<'objekt'>; readonly value: Wish | null } |
  { readonly type: 'update-personal'; readonly changes: Readonly<Partial<Omit<MyWavState, 'collection'>>> } |
  { readonly type: 'restore'; readonly mode: 'merge' | 'replace'; readonly backup: MyWavBackup })

export type CommitResult = { readonly status: 'saved' | 'already-applied' | 'conflict'; readonly record: MyWavRecord } |
  { readonly status: 'failed'; readonly reason: 'storage-unavailable' | 'quota' | 'invalid' | 'recovery-required' }

export interface TradeList {
  readonly have: Sparse<Id<'objekt'>, PositiveCount>
  readonly wish: Sparse<Id<'objekt'>, PositiveCount>
}

export interface TradeShare {
  readonly version: 2
  readonly catalog: 'objekt-slots-v1'
  readonly trade: TradeList
}

export interface TradeQuery {
  readonly mine: TradeList
  readonly peers: readonly { readonly id: Id<'trade-peer'>; readonly trade: TradeList }[]
}

export interface TradeMatch {
  readonly pairs: Count
  readonly wantedUnits: Count
  readonly offeredUnits: Count
  readonly wishCoverage: Ratio | null
  readonly agreement: Ratio | null
  readonly matches: readonly {
    readonly peerId: Id<'trade-peer'>
    readonly receive: Sparse<Id<'objekt'>, PositiveCount>
    readonly give: Sparse<Id<'objekt'>, PositiveCount>
  }[]
}

export interface PublicViews {
  home: HomeView; exhibition: ExhibitionView; members: MembersView; archive: WavArchiveView
  objekt: ObjektUniverseView; media: MediaView; lab: WavLabView
}

export interface SearchDocument {
  readonly ref: EntityRef
  readonly title: string
  readonly day: IsoDay | null
  readonly memberIds: readonly MemberId[]
}

export interface SearchIndex {
  readonly locale: Locale
  readonly documents: readonly SearchDocument[]
  readonly postings: Readonly<Record<string, readonly Count[]>>
}

export type ShardData = {
  [K in EntityKind as `entity/${K}`]: readonly Entities[K][]
} & {
  [K in keyof PublicViews as `view/${K}`]: PublicViews[K]
} & {
  'member/detail': readonly MemberDetail[]
  'index/search': SearchIndex
  'index/locations': readonly { readonly ref: EntityRef; readonly shardId: Id<'shard'>; readonly offset: Count }[]
  'history/video-views': readonly VideoViews[]
  'history/music': readonly MusicTrend[]
  'history/mints': readonly Mint[]
  'history/settlements': readonly Settlement[]
  'history/supply': readonly Supply[]
  'history/lab': readonly LabResult[]
}

export type Dataset = keyof ShardData

export interface BlobRef {
  readonly storage: 'pages' | 'r2'
  readonly path: AssetPath
  readonly bytes: PositiveCount
  readonly sha256: Sha256
}

export type Partition = { readonly by: 'page'; readonly page: Count } |
  { readonly by: 'period'; readonly period: WindowRange; readonly page: Count } |
  { readonly by: 'season'; readonly seasonId: Id<'season'>; readonly page: Count } |
  { readonly by: 'member'; readonly memberId: MemberId; readonly page: Count } |
  { readonly by: 'locale'; readonly locale: Locale; readonly page: Count }

export interface ShardRef extends BlobRef {
  readonly id: Id<'shard'>
  readonly dataset: Dataset
  readonly partition: Partition
  readonly rows: Count
  readonly serveUntil: IsoInstant | null
}

export type Shard<K extends Dataset = Dataset> = {
  [P in K]: { readonly schema: typeof archiveOsSchema; readonly id: Id<'shard'>; readonly dataset: P; readonly data: ShardData[P] }
}[K]

export type Feed = 'catalog' | 'editorial' | 'objekt' | 'ledger' | 'youtube-media' | 'youtube-views' |
  'instagram-recent' | 'instagram-history' | 'music-trend'

export interface SnapshotIndex {
  readonly schema: typeof archiveOsSchema
  readonly id: Id<'snapshot'>
  readonly publishedAt: IsoInstant
  readonly sources: readonly Source[]
  readonly feeds: Readonly<Record<Feed, Observed<{
    readonly sourceIds: NonEmpty<Id<'source'>>
    readonly records: Count
    readonly period: WindowRange | null
  }>>>
  readonly directories: Readonly<Record<Dataset, readonly ShardRef[]>>
}

export interface SnapshotRef extends BlobRef { readonly id: Id<'snapshot'>; readonly publishedAt: IsoInstant }

export interface CurrentSnapshot {
  readonly schema: typeof archiveOsSchema
  readonly revision: Count
  readonly current: SnapshotRef
  readonly previous: SnapshotRef | null
}

export interface SearchQuery {
  readonly text: string
  readonly locale: Locale
  readonly kinds: readonly EntityKind[]
  readonly members: readonly MemberId[]
  readonly period: WindowRange | null
  readonly cursor: Id<'cursor'> | null
  readonly limit: PositiveCount
}

interface WorkerOperations {
  pulse: { input: null; output: LivePulse }
  member: { input: MemberId; output: MemberDetail }
  market: { input: null; output: Market }
  search: { input: SearchQuery; output: { readonly hits: readonly SearchDocument[]; readonly next: Id<'cursor'> | null } }
  objekt: { input: { readonly filter: ObjektFilter; readonly cursor: Id<'cursor'> | null; readonly limit: PositiveCount };
    output: { readonly ids: readonly Id<'objekt'>[]; readonly next: Id<'cursor'> | null } }
  media: { input: { readonly filter: MediaFilter; readonly cursor: Id<'cursor'> | null; readonly limit: PositiveCount };
    output: { readonly ids: readonly Id<'video'>[]; readonly next: Id<'cursor'> | null } }
  reels: { input: { readonly filter: ReelFilter; readonly cursor: Id<'cursor'> | null; readonly limit: PositiveCount };
    output: ReelPage }
  lab: { input: LabQuery; output: LabResult }
  trade: { input: TradeQuery; output: TradeMatch }
}

type WorkerOperation = keyof WorkerOperations
type Job = { readonly requestId: Id<'request'>; readonly snapshotId: Id<'snapshot'> }

export type WorkerRequest = { readonly type: 'open'; readonly snapshot: SnapshotRef } |
  (Job & { readonly type: 'cancel' }) | {
    [K in WorkerOperation]: Job & { readonly type: 'query'; readonly operation: K; readonly input: WorkerOperations[K]['input'] }
  }[WorkerOperation]

export type WorkerReply = { readonly type: 'ready'; readonly snapshotId: Id<'snapshot'> } |
  { readonly type: 'open-failed'; readonly snapshotId: Id<'snapshot'>; readonly reason: 'invalid' | 'unavailable' } |
  (Job & { readonly type: 'failed'; readonly reason: 'invalid' | 'unavailable' | 'cancelled' | 'stale' }) | {
    [K in WorkerOperation]: Job & { readonly type: 'result'; readonly operation: K; readonly output: WorkerOperations[K]['output'] }
  }[WorkerOperation]
