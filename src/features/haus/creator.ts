import { asset } from '../../data/DataSyncService'
import type { Batch } from './surfaces'

// 76 x 157 mm phone, propped on the desk. Its atlas contains only the public
// profile and post fragments supplied by the creator. No dashboard is bundled.
export function phoneDock(b: Batch, x: number, y: number, z: number, gallery = false) {
  b.at({ x, y, z, ry: -0.26 }, () => {
    b.contact(0, 0, 0.192, 0.157, 0.002)
    b.box(0, 0.006, 0, 0.107, 0.012, 0.092, '#684e39', 'timber', 0.005)
    b.box(0, 0.044, -0.024, 0.043, 0.079, 0.016, '#8b7253', 'brass')
    b.at({ y: 0.091, rx: -0.226 }, () => {
      b.box(0, 0, 0, 0.076, 0.157, 0.009, '#b2aaa0', 'brass', 0.004)
      b.box(0, 0, 0.005, 0.073, 0.154, 0.002, '#11131a', 'ink')
      b.face(
        0,
        0.013,
        0.0064,
        0.071,
        0.071,
        gallery ? 'edition' : 'photo',
        '#ffffff',
        gallery
          ? b.mat.printPhoto(asset('media/haus/creator.webp'), 112, 112)
          : b.mat.photo(asset('media/haus/creator.webp'), 112, 112),
      )
      b.box(0, -0.043, 0.0067, 0.061, 0.01, 0.001, '#ecdfc9', 'ink')
      b.box(0, -0.068, 0.0067, 0.027, 0.001, 0.001, '#ccc', 'ink')
      // Keep a generous horizontal target without extending below the table.
      b.hit('creator', 0, 0.012, 0.01, 0.182, 0.157, 0.076)
    })
  })
}
