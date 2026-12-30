// Each JPEG is a complete 2400 x 3000 canvas. 576 x 720 pt = 8 x 10 in at 300 ppi.
export function printPdf(pages:Blob[]){
  if(!pages.length||pages.some(p=>p.type!=='image/jpeg'||!p.size))throw Error('PDF pages')
  const parts:BlobPart[]=[]
  let offset=0
  const refs:number[]=[0]
  function add(...contents:BlobPart[]){
    const chunk=new Blob(contents)
    offset+=chunk.size
    parts.push(chunk)
  }
  function obj(...contents:BlobPart[]){
    refs.push(offset)
    add((refs.length-1)+' 0 obj\n',...contents,'\nendobj\n')
  }
  add('%PDF-1.4\n%',new Uint8Array([233,239,230,232]),'\n')
  obj('<< /Type /Catalog /Pages 2 0 R /PageLayout /SinglePage >>')
  obj('<< /Type /Pages /Count '+pages.length+' /Kids [ '+pages.map((_,i)=>3*i+3+' 0 R').join(' ')+' ] >>')
  for(const [i,pic] of pages.entries()){
    obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 576 720] /Resources << /XObject << /Photo '+(3*i+4)+' 0 R >> >> /Contents '+(3*i+5)+' 0 R >>')
    obj('<< /Type /XObject /Subtype /Image /Width 2400 /Height 3000 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+pic.size+' >>\nstream\n',pic,'\nendstream')
    const draw='q\n576 0 0 720 0 0 cm\n/Photo Do\nQ\n'
    obj('<< /Length '+draw.length+' >>\nstream\n',draw,'endstream')
  }
  const start=offset
  add('xref\n0 '+refs.length+'\n0000000000 65535 f \n',refs.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join(''),
    'trailer\n<< /Root 1 0 R /Size '+refs.length+' >>\nstartxref\n'+start+'\n%%EOF\n')
  return new Blob(parts,{type:'application/pdf'})
}
