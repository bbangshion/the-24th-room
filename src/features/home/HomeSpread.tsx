import { Portal } from '../haus/Entry'
import Cover from '../issues/Cover'
import './homeSpread.css'

export default function HomeSpread(){
  return <div className="wrap spread2061Home">
    <Cover/>
    <div className="haus2061"><Portal/></div>
  </div>
}
