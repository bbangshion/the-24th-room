import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { bytes, atomically, mapLimit } from './network.mjs'

// Pinned IDs and JPEGs from the site's existing exhibition and weekly shoot credits.
// This list is independent of the upstream record order. It never follows a redirect.
const masters = [
  ["andless-s01-1", "https://pbs.twimg.com/media/HUZbZ4fbIAAtSVJ.jpg?name=orig", "ae744390413cdafaab8d03e312c04e3a7a1a3d99c1cb88db212a4762a0bdd964", 4096, 2732],
  ["andless-s01-2", "https://pbs.twimg.com/media/HUZbavKa0AAZ9Gp.jpg?name=orig", "30f2fcff235c861fe0c7acb5b0cef104e47d981ee4a005ee4370f4e8797f79f0", 4096, 2732],
  ["andless-s01-3", "https://pbs.twimg.com/media/HUZbbcWa8AAj5_N.jpg?name=orig", "2616282a29d2b318005802effcb82d359078bfaa52140aae77e960bd21340e1f", 4096, 2732],
  ["andless-s02-1", "https://pbs.twimg.com/media/HUZbrBCaoAAXiRA.jpg?name=orig", "5ffddcd189029ad77950f67625403f300049397de776fe5b0e68f0f43238fa66", 2732, 4096],
  ["andless-s02-2", "https://pbs.twimg.com/media/HUZbrp6bgAAKqxb.jpg?name=orig", "b4145376bc40bf551ae6497b1567df3735fbbd70513d4c477c83628dbf9b1cdf", 2732, 4096],
  ["andless-s02-3", "https://pbs.twimg.com/media/HUZbsYwakAA3KF5.jpg?name=orig", "21f5119130204a008e563c8fb10a4da0aff965a832693c210af1e1bb8a67f43b", 4096, 2732],
  ["andless-s03-1", "https://pbs.twimg.com/media/HUZdLPYakAAD5aw.jpg?name=orig", "133b26e419223fce7c3e111d1e05967d3fde9ba412e4a9ca30b580fdf2f2e4b1", 4096, 2732],
  ["andless-s03-2", "https://pbs.twimg.com/media/HUZdLwabUAAnwqM.jpg?name=orig", "9bea700aab07a7b591edae302d49b134412dec9b3619fbbb78f59b9cb2179563", 4096, 2732],
  ["andless-s03-3", "https://pbs.twimg.com/media/HUZdMRZbMAEv2L1.jpg?name=orig", "db5844bf7c430cc8747523afc99b259a7573b31be19a7e7a32ecc4af4dabb0bf", 4096, 2732],
  ["andless-s04-1", "https://pbs.twimg.com/media/HUZdUOAb0AADKQe.jpg?name=orig", "166c84ff233a1b4e851b54b77a919a79f800f853d63280467f64da82f0346543", 2732, 4096],
  ["andless-s04-2", "https://pbs.twimg.com/media/HUZdU7dawAAr0PA.jpg?name=orig", "b5ada40133b86fe350674557c30d39718ec31ef051b238c750e4337e9a0ed9f4", 2732, 4096],
  ["andless-s04-3", "https://pbs.twimg.com/media/HUZdVjCbgAAk0UI.jpg?name=orig", "67f5dc9e2b2b4d2de4ad831e0ced9c7c1ab917a84eda0e3508cfb71995a5fe4f", 4096, 2732],
  ["andless-s05-1", "https://pbs.twimg.com/media/HUZdjgibsAAk5jm.jpg?name=orig", "6d277c481cd5d35d11a1d3f095928ddb9ee90d3500f624bccbbfec3cb2a4ca85", 2732, 4096],
  ["andless-s05-2", "https://pbs.twimg.com/media/HUZdkOza0AAkawV.jpg?name=orig", "3b3e8ac554998b49474cfac3debc279eaa802fc42c1b326f9db1a844a5420991", 4096, 2732],
  ["andless-s05-3", "https://pbs.twimg.com/media/HUZdkzNa0AAMa07.jpg?name=orig", "34e1b152e515362af15b5595ff41a3807efea00c24bec39da3c310e606824c07", 4096, 2732],
  ["andless-s06-1", "https://pbs.twimg.com/media/HUZdslDb0AEJ1Y9.jpg?name=orig", "ca13401be300342d67d6d0dc4d65caf91d0441c2f6d5fa2447c53982324cb9f2", 2732, 4096],
  ["andless-s06-2", "https://pbs.twimg.com/media/HUZdtf8asAArk1y.jpg?name=orig", "106dd9b9547225ac47b3dccd4a6f2ecfba09fe0c24fd63d6d16e56a46ecea427", 4096, 2732],
  ["andless-s06-3", "https://pbs.twimg.com/media/HUZduFSa4AA8e6Z.jpg?name=orig", "97f4f040ebb69bbdce02742e156044d2f21fb260a5fe5ac94c4088da8a49e273", 4096, 2732],
  ["andless-s07-1", "https://pbs.twimg.com/media/HUZd4B8awAE1TZP.jpg?name=orig", "d1a54edfe95b960a3cb145b10c90a5af536458123e60d2ae7c24fb36efa9d0ee", 2732, 4096],
  ["andless-s07-2", "https://pbs.twimg.com/media/HUZd40MbgAAt61g.jpg?name=orig", "5c3727ab459fde06571df2f8f1563b26750cb96083c7f37c9db61ddc23fcfc28", 4096, 2732],
  ["andless-s07-3", "https://pbs.twimg.com/media/HUZd5XDaIAA1_9p.jpg?name=orig", "62e6c11e60ea15d3148ade5b0c43429d0c9fccde02b49cac79736a531f20eba1", 2732, 4096],
  ["andless-s08-1", "https://pbs.twimg.com/media/HUZeBibbUAAPVv2.jpg?name=orig", "d105f7f5e6e520524ff10720ac41c55fcce6919c5d96458cca43d5f2f7af4eed", 2732, 4096],
  ["andless-s08-2", "https://pbs.twimg.com/media/HUZeCQsa8AAQDqk.jpg?name=orig", "218143cf02449feba36ddbad5a5afea461ce0730f061ec1d5949ff306d8aa7e9", 4096, 2732],
  ["andless-s08-3", "https://pbs.twimg.com/media/HUZeC0ebgAAhW9J.jpg?name=orig", "bd6743a6642384df50810d34e84d0c3b5be2506a78c080afb04bcdc463daf00d", 2732, 4096],
  ["andless-s09-1", "https://pbs.twimg.com/media/HUe1UFobkAIlybY.jpg?name=orig", "f8dd14d33107b2911a9ee83c3338bde17a2d3037e6af47c76446a2270ebe93b1", 1199, 800],
  ["andless-s09-2", "https://pbs.twimg.com/media/HUe1UFqbAAEfjuS.jpg?name=orig", "d46c8eadae2096be4d70ae6a03fb1f0f0c00d4174184a3ee31117973c0a05be8", 1199, 800],
  ["andless-s09-3", "https://pbs.twimg.com/media/HUe1UFqbwAA9uXy.jpg?name=orig", "a28560d62f6c5775aaef20eab9ced8d10a97dbf314cb0af0b555bac42947224c", 1199, 800],
  ["andless-s10-1", "https://pbs.twimg.com/media/HUe1WEWbcAAEsUg.jpg?name=orig", "8a70f09cf0516b2022cab48ed9060552426b2a24c1e1af17c50537acb0aa488e", 1199, 800],
  ["andless-s10-2", "https://pbs.twimg.com/media/HUe1WEZakAA8ka-.jpg?name=orig", "b44b117bbf3cc8e9d5dcdc7bac8059560e2d783d3efaf19cc6c4ac03106be9eb", 1199, 800],
  ["andless-s10-3", "https://pbs.twimg.com/media/HUe1WEZaIAEPAgk.jpg?name=orig", "e1a6d45f6b10f669bd985118c1a2d0035c08d3d0b8137729bcfa300278cbadb3", 1199, 800],
  ["andless-s11-1", "https://pbs.twimg.com/media/HUe1YXda0AABOZS.jpg?name=orig", "52b7e31c682636874c131aaa884323bdc6d281ac28219ee4bd82bcd7b7dc3fc3", 1199, 800],
  ["andless-s11-2", "https://pbs.twimg.com/media/HUe1YXUb0AACLyq.jpg?name=orig", "299e05ee21a72426f5bb6740cc246d4af07ce1e2621cf5ed97409317fbf74ca2", 1199, 800],
  ["andless-s11-3", "https://pbs.twimg.com/media/HUe1YXWasAA7vh5.jpg?name=orig", "de6da50c3bc3fce2eb8cfcca4e8d86d859adfb176a22564adfbaf8971dcae3b9", 1199, 800],
  ["andless-s12-1", "https://pbs.twimg.com/media/HUe1afeasAAi8hx.jpg?name=orig", "7b359e9adbe29e823a5bf4c040c259116cf679b402bd8e4097b854d3c30d0d75", 1199, 800],
  ["andless-s12-2", "https://pbs.twimg.com/media/HUe1afhbcAE5ehH.jpg?name=orig", "88e49836cee75e056b03981020900dd373590fbeee517338163b4fa866c941b3", 1199, 800],
  ["andless-s12-3", "https://pbs.twimg.com/media/HUe1afgbEAAABRe.jpg?name=orig", "b0bafe121497b480a747dbcec1f5beb45c8508e019093d478b8ca06259404df9", 1199, 800],
  ["andless-s13-1", "https://pbs.twimg.com/media/HUe1dIBakAAuOWi.jpg?name=orig", "deaf5811792b10d3c5f213f38a9b66034c2a7d6a3e1048ffb9c61c2c096bf85f", 1199, 800],
  ["andless-s13-2", "https://pbs.twimg.com/media/HUe1dIeawAAxESg.jpg?name=orig", "94d6881bc6b30577b65281659f33f783b5f5d2358be0b0d1db8b8e2f33334a77", 1199, 800],
  ["andless-s13-3", "https://pbs.twimg.com/media/HUe1dIebMAAvw7K.jpg?name=orig", "1c99c64a517d89e9892372b0bb5a0deaf06cbc0908c4cd1eb88318671eb0db25", 1199, 800],
  ["andless-s14-1", "https://pbs.twimg.com/media/HUe1gYFbwAE4qKR.jpg?name=orig", "94490f6460e98c7391395e0d1e05af9d4b3ac3f273e71c9e5c75e87f03490765", 1199, 800],
  ["andless-s14-2", "https://pbs.twimg.com/media/HUe1gYIbEAAphTP.jpg?name=orig", "fa3b179851e2a39a49206029b94778d58953d6b4d132028ea0023bbf5b08f793", 800, 1199],
  ["andless-s14-3", "https://pbs.twimg.com/media/HUe1gYHa4AEVbeD.jpg?name=orig", "a3ace1666c272f420e4cb4e84e6c3e15ed5fa21406bed22f0fe584154638bfb3", 1199, 800],
  ["andless-s15-1", "https://pbs.twimg.com/media/HUe1mLSbAAADU09.jpg?name=orig", "eb2725c2f0365090bb22b2ad3ea878bedd08f1e374c0549ca6cb53f0cbfbad87", 1199, 800],
  ["andless-s15-2", "https://pbs.twimg.com/media/HUe1mLSbIAAvpnS.jpg?name=orig", "2c3817cd73f3a861977751b17b5f9e316f84e415d41a8baacf9f272f4ae81a3c", 800, 1199],
  ["andless-s15-3", "https://pbs.twimg.com/media/HUe1mLTbUAAR2oi.jpg?name=orig", "927b60c5d656705d7d22820e6a0b8ef7b58bf9e925e3daaec0c2f5794ff7211b", 1199, 800],
  ["andless-s16-1", "https://pbs.twimg.com/media/HUe1oq8bwAAVSlb.jpg?name=orig", "0aec342f025a5fd567d614517905bf121a4e778024319325443dccfce4fd742b", 800, 1199],
  ["andless-s16-2", "https://pbs.twimg.com/media/HUe1opGbAAAbgJ6.jpg?name=orig", "9f052c641c526dd80a1b429cd3c3c029d2014e38025c02896382677db6f54e5b", 800, 1199],
  ["andless-s16-3", "https://pbs.twimg.com/media/HUe1opDbkAE3OTn.jpg?name=orig", "0deb7246d7e96cfb85b221f2dfd19c9bd6f399c4739d9fdeee4802350b049112", 1199, 800],
  ["andless-s17-1", "https://pbs.twimg.com/media/HUjole_aEAAO92r.jpg?name=orig", "e00761ccc3ffa5028a1f3b5c20a46edc216cd8d5a8b015b4dd619d4e01bf2dc0", 4096, 2732],
  ["andless-s17-2", "https://pbs.twimg.com/media/HUjole-awAA1wqC.jpg?name=orig", "74c6a1f6a89d9891d6bcd243ff2d2cf04dd8fa3f08e22edf343cd206c3960a39", 4096, 2732],
  ["andless-s17-3", "https://pbs.twimg.com/media/HUjole-acAA__Ra.jpg?name=orig", "6de0d036299dc7a7aaff1e5f2ee58898d29e92d36f41cea59be19217fb4988ca", 2732, 4096],
  ["andless-s18-1", "https://pbs.twimg.com/media/HUjpAICa4AAKvQp.jpg?name=orig", "d9f1e2c5e5dce92e0fc2f1db1fb36ef1fe348197e92ee4a8d211afcfda04f716", 4096, 2732],
  ["andless-s18-2", "https://pbs.twimg.com/media/HUjpAIObgAAcLCM.jpg?name=orig", "b916d56fc5f5869e806dbf56e8aa62d48d5b9a5cf9f1ffa984b809dcf71e9688", 2732, 4096],
  ["andless-s18-3", "https://pbs.twimg.com/media/HUjpAIBaMAA1jne.jpg?name=orig", "c6758c93dd3785c771762ed566e926c88071a1b34aa03f3c5b8bebbc3369f0a3", 4096, 2732],
  ["andless-s19-1", "https://pbs.twimg.com/media/HUjpHroaAAAxslk.jpg?name=orig", "371b0237c6223ab48c7dafc70c195cb450a145633fc87148b733eb46198dbde3", 2732, 4096],
  ["andless-s19-2", "https://pbs.twimg.com/media/HUjpHrtbkAAsxe0.jpg?name=orig", "dbd5f36cfe67f9b28ceb09e9e92e00aaae91cc2d1a7a098f74b743291890240c", 2732, 4096],
  ["andless-s19-3", "https://pbs.twimg.com/media/HUjpHroaYAAhqzV.jpg?name=orig", "78ecf03864d325d03797c6a76e46d7d40d5f96dc9d9c9565f956bdd8f7b170ed", 4096, 2732],
  ["andless-s20-1", "https://pbs.twimg.com/media/HUjpRUvbEAAJgHj.jpg?name=orig", "d693fa279902b1a3986fb518328c052ae91d306823c50c651f4c7619905c87f4", 2732, 4096],
  ["andless-s20-2", "https://pbs.twimg.com/media/HUjpRUuawAA7RFT.jpg?name=orig", "5fd65da405c4e073b9f735c6335421c03ac96776c3f031a2e5ccbd05ce26b559", 2732, 4096],
  ["andless-s20-3", "https://pbs.twimg.com/media/HUjpRUvaUAEGsr-.jpg?name=orig", "de4a1515949fb82ea7c498e2fda9db02a1dad78b52201b1109f680b1aeb58bd9", 4096, 2732],
  ["andless-s21-1", "https://pbs.twimg.com/media/HUjpcVpagAA6y5O.jpg?name=orig", "b7e8a4b2398ec3f15a3db310559598aa2406b56407ab9865e8da7d744001d3ac", 2732, 4096],
  ["andless-s21-2", "https://pbs.twimg.com/media/HUjpcVvaUAAHu6Y.jpg?name=orig", "8c612f3cfae4bfefba917277f037c9d7b6d05a7a7992f615a6c5879c86f70e36", 2732, 4096],
  ["andless-s21-3", "https://pbs.twimg.com/media/HUjpcVza4AAQIJf.jpg?name=orig", "7653ce58c47008c16e27a1d0eedb409e5e073e508b6a2b16dce0d2872d585cfa", 4096, 2732],
  ["andless-s22-1", "https://pbs.twimg.com/media/HUjpjvUaEAA82jI.jpg?name=orig", "e08f876468c86ffe211d55e4a236d5363b94d1700de42c85c8c73ca1190ee463", 2732, 4096],
  ["andless-s22-2", "https://pbs.twimg.com/media/HUjpjvNbcAAACw6.jpg?name=orig", "ed0b4897e2c04df84bc69ce4b19288075fba61d1b9d98b00168c8d6cdb46ccbb", 4096, 2732],
  ["andless-s22-3", "https://pbs.twimg.com/media/HUjpjvUbwAA0xZY.jpg?name=orig", "aeb451fda3198968b9a777d5c14c1cd8059bf029d5a9d3a8760df14a23b07e8e", 4096, 2732],
  ["andless-s23-1", "https://pbs.twimg.com/media/HUjptPOaEAAcInl.jpg?name=orig", "3d92bddc318d16f79b73caa6cf15d32238842949619e68ec2218525554666d50", 2732, 4096],
  ["andless-s23-2", "https://pbs.twimg.com/media/HUjptPPaMAA9av5.jpg?name=orig", "4ce4ba99a4200ec50f8a79da64de88437adc438234d1e7a6ef8071bee2ef5a5c", 4096, 2732],
  ["andless-s23-3", "https://pbs.twimg.com/media/HUjptPjbcAASo9n.jpg?name=orig", "1d1f89d5671d0a05af5f09b555e3861f36af04c7de9d82d4f684868e14e91a0f", 4096, 2732],
  ["andless-s24-1", "https://pbs.twimg.com/media/HUjp2kyaEAAMFqP.jpg?name=orig", "5b91aa751fd4c2400557b8ed20c97dcd21e2eb7e186d65e2669788f39868ad8d", 2732, 4096],
  ["andless-s24-2", "https://pbs.twimg.com/media/HUjp2kwbQAA8HF0.jpg?name=orig", "34503da0cfc55e228bfbb47c59a118eecfe921b3efbd7a16d0b67cad68592f9d", 4096, 2732],
  ["andless-s24-3", "https://pbs.twimg.com/media/HUjp2kyb0AA5h33.jpg?name=orig", "313f6b2bd618b4edd62a624dba6a3ef76eb0e0656e27a328d2c73d364e56fb13", 4096, 2732],
  ["photo-30c1e201e2df241131107b", "https://pbs.twimg.com/media/HW-zRL9bQAAy0Dg?format=jpg&name=orig", "d5522eb18069b3e4f378fe66fcfc730c3fe7cec6ec4a453a7955628f52899bf9", 3024, 4032],
  ["photo-326cb134d27b180c15db19", "https://pbs.twimg.com/media/HW-zRL_aIAAv_DH?format=jpg&name=orig", "a1cfddceaeab83a9be6ab9c0ad6b619ed49f9fb7668f5dfc2a7add92bc48c484", 3024, 4032],
  ["photo-dbb227332d37a8d802d487", "https://pbs.twimg.com/media/HW-zRL-acAEKDYX?format=jpg&name=orig", "8d1f90ec283559efc44e577d293d98430fa05941e2bd81e55dd0ff2f3607cb5b", 2788, 3717],
  ["photo-f5591b3a9fd5c757f07c37", "https://pbs.twimg.com/media/HW-zRL_aEAA2vJa?format=jpg&name=orig", "19771518984ac7f89416e1e697dcb9acb0273cf9de71ee3252bdb02051c30979", 3024, 4032]
]
const digest=b=>createHash('sha256').update(b).digest('hex')
async function fetchArt(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok||!r.headers.get('content-type')?.startsWith('image/jpeg')){
    await r.body?.cancel()
    throw Error('Photo unavailable')
  }
  return bytes(r,6000000)
}
export async function cacheWeekly(root,load=fetchArt,seconds=75){
  const base=resolve(root,'media/wav-weekly'),deadline=Date.now()+seconds*1000
  const out=await mapLimit(masters,4,async ([key,url,hash,width,height])=>{
    try{
      const path=resolve(base,key+'.jpg')
      let data=await readFile(path).catch(()=>null)
      if(!data||digest(data)!==hash){
        if(Date.now()>deadline||!/^https:\/\/pbs\.twimg\.com\/media\/[a-zA-Z0-9_-]+(?:\.jpg\?name=orig|\?format=jpg&name=orig)$/.test(url))return
        data=await load(url,key)
        if(!data||data.length>6000000||digest(data)!==hash)return
        const m=await sharp(data,{limitInputPixels:20000000}).metadata()
        if(m.format!=='jpeg'||m.width!==width||m.height!==height)return
        await atomically(path,data)
      }
      // Only the four phone photos lack a local, screen-sized edition.
      if(key.startsWith('photo-')){
        const thumb=resolve(base,key+'-m.webp')
        if(!(await readFile(thumb).catch(()=>null))?.length){
          const preview=await sharp(data).autoOrient().resize({width:1600,height:1920,fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer()
          await atomically(thumb,preview)
        }
      }
      return key
    }catch{return}
  })
  const ready=out.filter(Boolean)
  const index=resolve(base,'catalog.json'),next=JSON.stringify(ready)+'\n'
  if(await readFile(index,'utf8').catch(()=>'')!==next)await atomically(index,next)
  console.log('WAV Editions masters',ready.length,'/',masters.length)
  return ready
}
