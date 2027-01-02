import Postcard212 from './Postcard212'
import {usePicks212} from './picks212'
import {useInbox212} from './useInbox212'

export default function Home212(){
 const {ids}=usePicks212()
 const {unread,status,box}=useInbox212()
 return <Postcard212 ids={ids} count={unread.length} compact ready={status==='ok'||box.ready.includes('photo')}/>
}
