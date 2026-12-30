// Seoul only. The request never includes a user's location, room or identity.
export const forecast='https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,precipitation,weather_code,is_day&timeformat=unixtime&timezone=Asia%2FSeoul'
export type Sky={at:number;wet:boolean;day:boolean;c:number}
export function parseSky(raw:unknown,now=Date.now()):Sky|undefined{
  const v=(raw as {current?:Record<string,unknown>})?.current
  if(!v)return
  const {temperature_2m:c,precipitation:mm,time,weather_code:code,is_day:day}=v
  if(typeof c!=='number'||!Number.isFinite(c)||c< -60||c>60||typeof mm!=='number'||!Number.isFinite(mm)||mm<0||
    typeof time!=='number'||!Number.isSafeInteger(time)||time*1000>now+900000||time*1000<now-3600000||
    typeof code!=='number'||!Number.isInteger(code)||code<0||code>99||!(day===0||day===1))return
  return {at:time*1000,wet:(mm>0||code>=51&&code<=67||code>=80&&code<=82||code>=95)&&!(code>=71&&code<=77||code===85||code===86),day:day===1,c}
}
