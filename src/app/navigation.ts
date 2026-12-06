import { Aperture, Archive, AudioLines, Boxes, ChartNoAxesColumn, House, ScanLine, UsersRound } from 'lucide-react'
import type { Section } from './routes'
export const navigation = [
  { id:'home', label:'HOME', korean:'메인', icon:House },
  { id:'exhibition', label:'EXHIBITION', korean:'디지털 전시', icon:Aperture },
  { id:'members', label:'MEMBERS', korean:'24인 아카이브', icon:UsersRound },
  { id:'archive', label:'WAV ARCHIVE', korean:'검색 · 일정', icon:Archive },
  { id:'objekt', label:'OBJEKT', korean:'도감 · 월드컵', icon:Boxes },
  { id:'media', label:'SIGNAL & MEDIA', korean:'영상 기록', icon:AudioLines },
  { id:'lab', label:'WAV LAB', korean:'데이터 연구소', icon:ChartNoAxesColumn },
  { id:'my', label:'MY WAV', korean:'내 덕질 기록', icon:ScanLine },
] satisfies {id:Section;label:string;korean:string;icon:typeof House}[]
