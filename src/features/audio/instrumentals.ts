export const instrumentals = [
  { id:"WAV-01",title:"Room 24",volume:0 },
  { id:'YPQzcD1ZcbI', title:'Colorful', volume:1 },
  { id:'olfLtFOJFYY', title:'Speed Love', volume:1 },
  { id:'vXlDTeYqsaw', title:'Generation', volume:1 },
  { id:'-E_ta9lw-jQ', title:'Rising', volume:1 },
  { id:'ZBVNgxu2Oq8', title:'Girls Never Die', volume:2 },
  { id:'0TiGNAjGs6k', title:'Midnight Flower', volume:2 },
  { id:'VJ_71frNyT4', title:'Love2Love', volume:3 },
  { id:'nbhQ7VFzd1E', title:'Q&A', volume:3 },
  { id:'a89BrGMggio', title:'Love Child', volume:3 },
  { id:'rkxQGYWK-U0', title:'Diablo', volume:3 },
] as const

export type Instrumental = (typeof instrumentals)[number]
