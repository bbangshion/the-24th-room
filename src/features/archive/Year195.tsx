import year from 'virtual:year195'
import {useLocale} from '../../i18n/locale'
import {asset} from '../../data/DataSyncService'
import YearBook from './YearBook'

export default function Year195({params}:{params:URLSearchParams}){
 return <YearBook year={year} lang={useLocale()} cover={asset('media/entrance-group-1024.jpg')} params={params}/>
}
