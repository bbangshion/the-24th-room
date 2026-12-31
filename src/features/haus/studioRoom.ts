import { memberIndex } from '../../data/catalog'
import { placed } from './furnishing'
import { writing } from './roomLayout167'
import { printUrl } from './collection'
import { phoneDock } from './creator'
import { studioRail } from './joinery'
import { recordCover } from './collection'
import { asset } from '../../data/DataSyncService'
import type { Batch } from './surfaces'
import type { SceneData } from './scene'
import {
  half,
  oak,
  walnut,
  ink,
  bronze,
  cream,
  plant,
  books,
  lamp,
  rug,
  sideboard,
  outlet,
  windowBay,
  label,
} from './fittings'
import { limit } from './motion'

export function furnishStudio(b: Batch, data: SceneData, x: number, z: number) {
  const { wall, frames, rotation, waiting } = data.exhibits
  b.at({ x: -0.48, z, ry: Math.PI }, () => windowBay(b, 1.75))
  b.at({ z: -z }, () => {
    studioRail(b)
    const fan = data.exhibits.slogan && memberIndex.get(data.exhibits.slogan)
    if (fan) {
      const cx = 0.733,
        cy = 2.154
      b.face(cx + 0.01, cy - 0.012, 0.017, 1.46, 0.197, 'shade', '#41312a')
      b.box(cx, cy, 0.039, 1.437, 0.182, 0.008, cream, 'linen')
      b.print(cx, cy, 0.044, 1.42, 0.168, 852, 101, (c, w, h) => {
        label(fan.id + '    /    ' + fan.ko + ' 언제나 네 곁에', '#28282a', '#fffbf2')(c, w, h)
        c.fillStyle = fan.color
        for (const x of [0, w - 18]) c.fillRect(x, 0, 18, h)
      })
      for (const dx of [-0.656, 0.656]) b.box(cx + dx, cy + 0.083, 0.05, 0.026, 0.037, 0.013, bronze, 'brass')
      b.hit('goods-slogan', cx, cy, 0.047, 1.43, 0.187, 0.03)
    }
    sideboard(b, 0.118, 0.26, 3.12, 0.69)
    b.box(-0.902, 1.539, 0.034, 1.494, 1.25, 0.06, walnut, 'timber')
    b.box(-0.902, 1.539, 0.07, 1.444, 1.2, 0.022, '#8a8267', 'linen')
    b.hit('wall', -0.892, 1.529, 0.071, 1.5, 1.266, 0.03)
    b.box(0.161, 1.603, 0.047, 0.521, 0.715, 0.069, walnut, 'timber')
    b.box(0.161, 1.603, 0.083, 0.475, 0.66, 0.018, cream)
    if(data.framed)b.print(.161,1.603,.095,.424,.594,256,360,(ctx,w,h)=>{
      ctx.fillStyle='#222825';ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#d4b17f';ctx.font='italic 90px Georgia,serif';ctx.textAlign='center'
      ctx.fillText('24',w/2,144);ctx.fillRect(34,190,w-68,1)
      ctx.font='15px sans-serif';ctx.fillText('M Y    M O M E N T',w/2,239)
      ctx.font='italic 24px Georgia,serif';ctx.fillText('with tripleS',w/2,285)
    })
    else {
      const journalPrint=rotation?.startsWith('https://cdn.publishingkit.net/')
      const uv=journalPrint&&rotation?b.mat.photo(rotation,192,240,false,undefined,undefined,(ctx,w,h,im)=>{
        // The frame and the atlas cell have different proportions.
        const scale=Math.min(.424/im.naturalWidth,.594/im.naturalHeight)
        const dw=w*im.naturalWidth*scale/.424,dh=h*im.naturalHeight*scale/.594
        ctx.fillStyle='#f3e9d8'
        ctx.fillRect(0,0,w,h)
        ctx.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh)
      }):b.mat.photo(rotation||'',192,240)
      b.face(.161,1.603,.095,.424,.594,'photo','#fff6ed',uv)
    }
    b.hit('rotation', 0.161, 1.608, 0.081, 0.54, 0.73, 0.074)
    b.box(0.94, 1.515, 0.048, 0.78, 0.658, 0.078, walnut, 'timber')
    b.box(0.94, 1.515, 0.092, 0.748, 0.62, 0.013, '#645443', 'linen')
    b.hit('frames', 0.94, 1.52, 0.141, 0.8, 0.694, 0.128)
    // Shallow glazed cabinet around the seven existing sockets, sharing the batch materials.
    for(const x of [0.56,1.32])b.box(x,1.515,0.141,0.018,0.658,0.117,walnut,'timber')
    for(const y of [1.195,1.835]){
      b.box(0.94,y,0.141,0.753,0.018,0.117,walnut,'timber')
      b.box(0.94,y,0.2,0.747,0.004,0.003,bronze,'brass')
    }
    b.face(0.94,1.515,0.185,0.741,0.62,'glass','#b5d8e0')
    b.face(0.94,1.795,0.143,0.689,0.013,'matte','#ffe9bb')
    b.face(0.94,1.73,0.14,0.762,0.19,'halo','#ffc57d')
    b.box(1.277,1.51,0.197,0.012,0.081,0.015,bronze,'brass')
    b.print(0.94, 1.706, 0.108, 0.48, 0.068, 268, 39, label('O B J E K T    /    2 4', '#645443'))
    const fallback = [
      [24, 48],
      [61, 27],
      [83, 48],
      [59, 75],
    ]
    for (let i = 0; i < 4; i++) {
      const shot=data.selection17?.[i]
      const p = wall[i],
        strip = p?.frameStyle === '인생네컷',
        pola = p ? p.frameStyle === '폴라로이드' : i > 0
      const w = strip ? 0.158 : i ? 0.227 : 0.474,
        h = strip ? 0.612 : i ? 0.292 : 0.674
      const cx =
        -0.903 +
        limit(((p?.position.x ?? fallback[i][0]) / 100 - 0.5) * 1.4, -0.693 + w * 0.5, 0.693 - w * 0.5)
      const cy =
        1.537 +
        limit((0.5 - (p?.position.y ?? fallback[i][1]) / 100) * 1.15, -0.558 + h * 0.5, 0.558 - h * 0.5)
      b.at({ x: cx, y: cy, z: 0.117 + i * 0.031, rz: [0.032, -0.071, 0.056, -0.03][i] }, () => {
        b.face(0.008, -0.016, -0.014, w * 1.52, h * 1.37, 'shade', '#402b17')
        b.box(0, 0, 0, w, h, 0.018, strip ? ink : i ? cream : '#e9ddc3')
        b.hit(p ? 'photo-' + p.memberId : shot?'prints18':'wall', 0, 0, 0, w, h, 0.027)
        const imageW = w - 0.026,
          imageH = h - (pola ? 0.055 : 0.035)
        if (p?.url) {
          const uv = b.mat.photo(p.url, i ? 104 : 224, i ? 152 : 300, strip)
          b.inGroup(p.isPublic ? b.pictures : b.privateLayer, () => {
            b.face(0, pola ? 0.012 : 0, 0.011, imageW, imageH, 'photo', b.mat.day ? '#fffaf2' : '#e8d4ba', uv)
          })
        } else if (shot) {
          const uv=b.mat.photo(shot,i?104:224,i?152:300)
          b.inGroup(b.privateLayer,()=>b.face(0,pola?.012:0,.011,imageW,imageH,'photo','#fffaf2',uv))
        } else if (!i) {
          b.face(
            0,
            0,
            0.011,
            imageW,
            imageH,
            'photo',
            '#fffdfa',
            b.mat.photo(asset('media/haus/mark.webp'), 184, 250),
          )
        } else {
          // Empty pegs display release artwork. No write to the user's photo slots.
          const id = ['', 'access', 'dream-drip', 'lit-pop'][i]
          b.face(0, 0.014, 0.011, imageW, imageW, 'photo', '#fffdf7', b.mat.photo(recordCover(id), 120, 120))
        }
        b.oval(0, h * 0.5 - 0.018, 0.018, 0.019, 0.019, 0.012, bronze, 'brass')
      })
    }
    // Mat opening is actual card size, the featured slot gets its own wide brass mat.
    for (const [i, frame] of frames.slice(0, 7).entries()) {
      const cx = i ? 0.911 + ((i - 1) % 3) * 0.13 : 0.716,
        cy = i ? 1.546 - Math.floor((i - 1) / 3) * 0.169 : 1.462
      const rare = ['Double', 'Premier', 'Special', 'Glow', 'Nova'].includes(frame.grade || '')
      b.box(cx, cy, 0.112, i ? 0.099 : 0.185, i ? 0.137 : 0.294, 0.023, rare || !i ? bronze : oak, 'brass')
      b.box(cx, cy, 0.126, i ? 0.09 : 0.164, i ? 0.124 : 0.275, 0.006, '#dbcbaa')
      b.inGroup(b.pictures, () => {
        if (frame.url)
          b.face(cx,cy,0.133,i?0.068:0.143,i?0.105:0.221,'photo','#ffffff',b.mat.photo(frame.url,i?110:198,i?170:306))
        else b.face(cx, cy, 0.133, 0.055, 0.085, 'linen', '#8c7b68')
      })
    }
    lamp(b, -1.332, 0.69, 0.309)
    b.face(-1.332, 1.09, 0.247, 1.365, 1.88, 'halo', '#ffbf7b')
    books(b, 1.165, 0.69, 0.304, 3, true)
    books(b, -0.57, 0.69, 0.32, 7, true)
    // Freestanding double frame. Private surfaces are omitted by both capture modes.
    if (data.exhibits.signed.length) {
      b.inGroup(b.privateLayer, () => {
        b.at({ x: [0.277, 0.364, 0.447][data.exhibits.stand ?? 1], y: 0.69, z: 0.379, ry: -0.13 }, () => {
          b.contact(0, 0, 0.49, 0.166, 0.002)
          b.box(0, 0.014, 0, 0.402, 0.028, 0.108, walnut, 'timber', 0.006)
          b.box(0, 0.026, 0.054, 0.379, 0.003, 0.002, bronze, 'brass')
          data.exhibits.signed.forEach((url, index) => {
            if (!url) return
            b.at(
              {
                x: data.exhibits.signed.length === 1 ? 0 : index ? 0.093 : -0.093,
                y: 0.154,
                z: 0,
                rx: -0.119,
                ry: index ? -0.085 : 0.085,
              },
              () => {
                b.box(0, 0, 0, 0.173, 0.264, 0.017, walnut, 'timber', 0.004)
                b.box(0, 0, 0.009, 0.163, 0.254, 0.002, bronze, 'brass')
                b.box(0, 0, 0.011, 0.16, 0.251, 0.002, cream)
                b.face(0, 0, 0.013, 0.15, 0.2375, 'photo', '#fffaf0', b.mat.photo(url, 144, 228))
                b.hit('signed', 0, 0, 0, 0.176, 0.268, 0.03)
              },
            )
          })
        })
      })
    }
    plant(b, data.exhibits.signed.length ? -0.008 : 0.18, 0.69, 0.224, 0.54)
  })
  if (waiting) {
    const y = 0.293
    b.hit('delivery', -0.52, y / 2, -1.06, 0.49, y, 0.35, true)
    b.contact(-0.52, -1.06, 0.844, 0.68, 0.024)
    b.at({ x: -0.52, z: -1.06, ry: -0.125 }, () => {
      b.box(0, 0.149, 0, 0.48, 0.275, 0.341, '#af8052')
      b.box(0, 0.271, 0, 0.487, 0.044, 0.349, '#cba26d')
      b.box(0, 0.154, 0, 0.055, 0.28, 0.355, '#ac6939')
      b.print(0.13, 0.142, 0.174, 0.142, 0.067, 116, 52, label('HAUS', '#f3e1bf', ink))
      b.box(0.123, 0.297, 0.014, 0.141, 0.004, 0.092, cream)
    })
  }
  placed(b, 'rug', data.decor, () => rug(b, 0.26, 0.2, 1.79, 1.95, '#758573'))
  b.at({ x: -x, ry: half }, () => {
    b.hit('calendar', 1.32, 1.53, 0.05, 0.43, 0.673, 0.11)
    b.box(1.32, 1.53, 0.046, 0.422, 0.661, 0.054, walnut, 'timber')
    b.print(1.32, 1.53, 0.078, 0.401, 0.631, 132, 182, (c, w, h) => {
      c.fillStyle = '#f5edda'
      c.fillRect(0, 0, w, h)
      c.textAlign = 'center'
      c.fillStyle = '#904731'
      c.font = 'italic 52px Georgia,serif'
      c.fillText(data.today.slice(5, 7), w / 2, 56)
      c.fillStyle = ink
      c.font = '12px sans-serif'
      const date = new Date(data.today.slice(0, 7) + '-01T00:00Z')
      const month = date.getUTCMonth(),
        first = date.getUTCDay()
      for (let i = 1; i <= 31; i++) {
        date.setUTCDate(i)
        if (date.getUTCMonth() !== month) break
        c.fillStyle = i === Number(data.today.slice(-2)) ? '#b74b2c' : ink
        c.fillText(String(i), 12 + 18 * ((first + i - 1) % 7), 79 + Math.floor((first + i - 1) / 7) * 17)
      }
    })
  })
  placed(b, 'desk', data.decor, () =>
    b.at({ x: -x, ry: half }, () => {
      const { monitor: m, lamp: light, dock, surface } = writing
      // A full-height solid box here used to intercept taps on the phone.
      b.hit('desk', 0.12, surface / 2, 0.317, 1.316, surface, 0.606, true)
      b.hit('desk', m.x, m.y, m.z, m.width, m.height, m.depth + 0.008)
      b.hit('desk', 0.046, 0.794, 0.475, 0.465, 0.05, 0.155)
      b.box(0.12, 0.744, 0.317, 1.316, 0.052, 0.606, oak, 'timber', 0.012)
      for (const t of [-0.415, 0.655]) b.box(t, 0.37, 0.314, 0.048, 0.73, 0.5, walnut, 'timber')
      b.box(m.x, surface + 0.009, m.z, 0.207, 0.018, 0.152, ink, 'matte', 0.007)
      b.box(m.x, 0.88, m.z, 0.056, 0.19, 0.043, ink)
      b.box(m.x, m.y, m.z, m.width, m.height, m.depth, ink, 'matte', 0.018)
      b.print(m.x, m.y + 0.003, m.z + m.depth / 2 + 0.002, 0.629, 0.35, 315, 175, (c, w, h) => {
        const night = c.createLinearGradient(0, 0, w, h)
        night.addColorStop(0, '#334741')
        night.addColorStop(1, '#101b1a')
        c.fillStyle = night
        c.fillRect(0, 0, w, h)
        c.lineWidth = 0.9
        c.strokeStyle = '#d9bb8454'
        for (let i = 0; i < 6; i++) {
          c.beginPath()
          c.arc(w * 0.89, h * 1.19, 87 + i * 8, 0, Math.PI * 2)
          c.stroke()
        }
        c.fillStyle = '#ffebca'
        c.font = '34px Georgia,serif'
        c.fillText('THE 24TH', 23, 86)
        c.fillStyle = '#dfc092'
        c.font = '12px sans-serif'
        c.fillText('W A V    /    H A U S', 25, 112)
        c.fillRect(25, 44, 29, 2)
      })
      b.box(0.046, 0.791, 0.475, 0.449, 0.037, 0.139, '#d9d3bd', 'matte', 0.013)
      for (let row = 0; row < 5; row++)
        for (let col = 0; col < 15; col++)
          b.box(
            -0.157 + col * 0.029,
            0.811,
            0.422 + row * 0.026,
            0.025,
            0.005,
            0.022,
            col === 0 && row === 0 ? '#ae6550' : '#aaa696',
          )
      b.oval(-0.278, 0.795, 0.453, 0.062, 0.049, 0.093, cream)
      phoneDock(b, dock.x, surface + 0.001, dock.z)
      // The power strip sits below the desktop and travels with it.
      b.box(0.423, 0.672, 0.082, 0.404, 0.08, 0.066, ink, 'matte', 0.006)
      b.at({ z: 0.089 }, () => outlet(b, 0.49, 0.672))
      b.line(
        [
          [m.x, 1.04, m.z - 0.029],
          [m.x, 0.976, 0.162],
          [m.x, 0.767, 0.12],
          [0.448, 0.624, 0.15],
          [0.52, 0.622, 0.15],
          [0.52, 0.672, 0.13],
        ],
        0.006,
        ink,
      )
      b.lathe(m.x, surface + 0.001, 0.12, 0.019, 0.003, ink)
      lamp(b, light.x, surface, light.z)

      b.at({ x: 0.12, z: 0.99, ry: 0.18 }, () => {
        b.hit('desk', 0, 0.448, 0, 0.458, 0.896, 0.463, true)
        b.contact(0, 0, 0.82, 0.75)
        for (const t of [-1, 1])
          for (const r of [-1, 1]) b.lathe(0.173 * t, 0.218, 0.18 * r, 0.018, 0.436, oak, 'timber')
        b.box(0, 0.44, 0, 0.453, 0.093, 0.432, leafTone, 'linen', 0.041)
        b.box(0, 0.657, 0.19, 0.45, 0.472, 0.058, walnut, 'timber', 0.025)
      })
    }),
  )
  placed(b, 'drawer', data.decor, () =>
    b.at({ x: -x, ry: half }, () => {
      sideboard(b, -0.951, 0.239, 0.609, 0.613, 'drawer')
      plant(b, -0.919, 0.613, 0.244, 0.69)
    }),
  )
  placed(b, 'badges', data.decor, () =>
    b.at({ x, ry: -half }, () => {
      sideboard(b, -1.116, 0.215, 0.872, 0.804, 'badges')
      for (let i = 0; i < 3; i++) {
        const a = -1.11 + (i - 1) * 0.233
        b.lathe(a, 0.832, 0.281, 0.074, 0.055, walnut, 'timber')
        b.lathe(a, 0.921, 0.281, 0.018, 0.131, bronze, 'brass')
        b.oval(a, 1.014, 0.281, 0.143, 0.16, 0.041, bronze, 'brass')
      }
    }),
  )
  placed(b, 'albums', data.decor, () =>
    b.at({ x, ry: -half }, () => {
      b.hit('albums', 0.039, 0.62, 0.165, 0.921, 1.24, 0.33, true)
      for (let j = 0; j < 4; j++) {
        b.box(0.039, 0.113 + j * 0.358, 0.16, 0.85, 0.046, 0.326, walnut, 'timber')
        if (j < 3) books(b, -0.32, 0.142 + j * 0.358, 0.164, 15 - j, true)
      }
      for (const s of [-1, 1]) b.box(0.039 + s * 0.428, 0.648, 0.166, 0.045, 1.121, 0.344, oak, 'timber')
    }),
  )
  b.at({ x, ry: -half }, () => {
    const p = data.decor.poster
    if (p.member) {
      const w = p.size * 0.0075,
        h = w * 1.38
      const u = -0.69 + (p.x / 100 - 0.5) * (2.38 - w),
        v = 1.93 + (0.5 - p.y / 100) * (1.06 - h)
      b.face(u + 0.013, v - 0.024, 0.018, w * 1.19, h * 1.14, 'shade', '#352a22')
      b.box(u, v, 0.036, w, h, 0.038, [walnut, cream, ink][p.frame], 'timber')
      b.box(u, v, 0.056, w - 0.033, h - 0.033, 0.004, cream)
      b.face(
        u,
        v,
        0.06,
        w - 0.066,
        h - 0.081,
        'photo',
        '#fffdf6',
        b.mat.portrait(data.exhibits.portraits[p.member], printUrl(p.member), 236, 324),
      )
      b.hit('design', u, v, 0.048, w, h, 0.05)
    }
    b.box(1.22, 1.384, 0.057, 1.01, 0.872, 0.071, '#a77854', 'timber')
    b.hit('tickets', 1.22, 1.384, 0.09, 1.05, 0.89, 0.148)
    for (let i = 0; i < 6; i++)
      b.at(
        {
          x: 1.018 + (i % 2) * 0.426,
          y: 1.604 - Math.floor(i / 2) * 0.223,
          z: 0.102,
          rz: 0.084 * Math.cos(i * 3.67),
        },
        () => {
          b.box(0, 0, 0, 0.325, 0.144, 0.009, i % 3 ? cream : '#bbba99')
          b.box(0.077, 0, 0.006, 0.014, 0.138, 0.003, ink)
          for (let n = 0; n < 4; n++)
            b.box(-0.045, 0.024 - n * 0.014, 0.007, n === 0 ? 0.18 : 0.135, 0.006, 0.003, ink)
          b.oval(0, 0.06, 0.013, 0.017, 0.017, 0.013, bronze, 'brass')
        },
      )
  })
}
const leafTone = '#76806a'
