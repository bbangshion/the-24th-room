import { useWav } from '../../app/wavState'
import { memberIndex } from '../../data/catalog'
import { usePrints } from './prints'
import { selectedPrint } from './collection'
import { fanMember } from './Parcel'
import { useMemo, useEffect, useSyncExternalStore } from 'react'
import { media, DataSyncService } from '../../data/DataSyncService'
import { useHaus } from './store'
import { usePictures } from './photos'
import type { Member } from '../../data/model'
export function useExhibits(rotation: Member, enabled: boolean, gallery: boolean) {
  const { favorites } = useWav()
  const { museumPrints, room, wall, deliveries, display, signed, slogan, stand } = useHaus(),
    pics = usePictures(enabled ? wall.slots : []),
    signedUrls = usePictures(enabled ? (signed ?? []) : [])
  const prints = usePrints()
  const { archive } = DataSyncService
  const { objekts } = useSyncExternalStore(archive.subscribe, archive.get).value
  useEffect(() => {
    if (gallery && display?.card) void archive.refresh()
    if (enabled && (room.featuredObjektId || room.exhibitSlotIds.some(Boolean))) void archive.refresh()
  }, [enabled, room, archive, gallery, display?.card])
  const cards = useMemo(
    () =>
      [room.featuredObjektId, ...room.exhibitSlotIds].map(
        (id) =>
          (id ? objekts.find((o) => o.id === id) : undefined) ?? {
            image: fanMember(id) ? selectedPrint(fanMember(id)!.id).image : undefined,
            klass: id.split('-')[2],
          },
      ),
    [room, objekts],
  )
  return {
    curators: (museumPrints ?? favorites).filter((id) => memberIndex.has(id)).slice(0, 4),
    signed: signedUrls,
    stand: [0, 1, 2].includes(stand ?? -1) ? stand : 1,
    slogan: slogan ? memberIndex.get(slogan)?.id : undefined,
    showcase:
      gallery && display?.card
        ? { ...display, url: media(objekts.find((o) => o.id === display.card)?.image) }
        : undefined,
    portraits: Object.fromEntries(Object.entries(prints).map(([k, v]) => [k, v.src])),
    waiting: deliveries.some((x) => x.status === 'pending'),
    wall: wall.slots.map((v, i) => ({ ...v, url: pics[i] })),
    frames: cards.map((c) => ({ url: media(c?.image), grade: c?.klass })),
    rotation: media(selectedPrint(rotation.id).image),
  }
}
