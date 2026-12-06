import type { Dimension, Member } from '../../data/model'

export interface Point { x:number; y:number }
export interface Node extends Point {
  id:string; name:string; kind:'member'|'dimension'; color:string; radius:number
  vx:number; vy:number
}
export interface Edge { a:Node; b:Node }
export interface Graph { nodes:Node[]; edges:Edge[] }

export function createGraph(members:Member[],dimensions:Dimension[]):Graph {
  const circular=(index:number,count:number,radius:number)=>({
    x:Math.cos(index/count*Math.PI*2-Math.PI/2)*radius,y:Math.sin(index/count*Math.PI*2-Math.PI/2)*radius,
  })
  const people:Node[]=members.map((member,i)=>({...circular(i,members.length,200),id:member.id,name:member.ko,kind:'member',color:member.room.accent,radius:9,vx:0,vy:0}))
  const groups:Node[]=dimensions.map((unit,i)=>({...circular(i,dimensions.length,340),id:unit.id,name:unit.title,kind:'dimension',color:'#977c68',radius:6,vx:0,vy:0}))
  const list=new Map(people.map(node=>[node.id,node]))
  const edges=dimensions.flatMap((dim,index)=>dim.members.flatMap(id=>{
    const member=list.get(id)
    return member?[{a:member,b:groups[index]}]:[]
  }))
  return {nodes:[...people,...groups],edges}
}

export function tick(graph:Graph,dragged?:Node) {
  const {nodes,edges}=graph
  for(let i=0;i<nodes.length;i++) {
    const a=nodes[i]
    for(let j=i+1;j<nodes.length;j++) {
      const b=nodes[j]
      const dx=b.x-a.x || .002,dy=b.y-a.y
      const distance=Math.max(9,Math.hypot(dx,dy))
      const force=Math.min(5,3500/(distance*distance))+(distance<27 ? (27-distance)*.042 : 0)
      const fx=force*dx/distance,fy=force*dy/distance
      a.vx-=fx;a.vy-=fy;b.vx+=fx;b.vy+=fy
    }
  }
  for(const {a,b} of edges) {
    const dx=b.x-a.x,dy=b.y-a.y,distance=Math.max(1,Math.hypot(dx,dy))
    const force=(distance-125)*.006
    const fx=force*dx/distance,fy=force*dy/distance
    a.vx+=fx;a.vy+=fy;b.vx-=fx;b.vy-=fy
  }
  let energy=0
  for(const node of nodes) {
    if(node===dragged) {node.vx=0;node.vy=0;continue}
    node.vx=(node.vx-node.x*.003)*.8
    node.vy=(node.vy-node.y*.003)*.8
    node.x+=node.vx;node.y+=node.vy
    energy+=Math.abs(node.vx)+Math.abs(node.vy)
  }
  return energy
}

export function relatedNodes(graph:Graph,id:string) {
  const focus=new Set([id])
  const units=new Set(graph.edges.filter(edge=>edge.a.id===id).map(edge=>edge.b.id))
  for(const edge of graph.edges) {
    if(edge.b.id===id || units.has(edge.b.id)) {focus.add(edge.b.id);focus.add(edge.a.id)}
  }
  return focus
}
