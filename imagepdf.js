window.nammaImagePDF=async function(files){
 if(!files.length||files.length>12)throw Error('Choose 1–12 images');
 let pages=[], previews=[], enc=new TextEncoder();
 for(const file of files){
  if(file.size>12000000)throw Error('Image too large');
  const im=await createImageBitmap(file),cv=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(im.width,im.height));
  cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
  let ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);im.close?.();
  let blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.82));if(!blob)throw Error('Invalid image');
  pages.push({w:cv.width,h:cv.height,data:new Uint8Array(await blob.arrayBuffer())});cv.style.maxWidth='100%';previews.push(cv)
 }
 let parts=[],offsets=[0],len=0,push=x=>{let b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length},obj=(i,x)=>{offsets[i]=len;push(i+' 0 obj\n');if(Array.isArray(x))x.forEach(push);else push(x);push('\nendobj\n')};
 push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 pages.forEach((p,i)=>{let page=3+i*3,im=page+1,content=page+2,w=595,h=842,r=Math.min(555/p.w,802/p.h),dw=(p.w*r).toFixed(3),dh=(p.h*r).toFixed(3),cmd='q '+dw+' 0 0 '+dh+' '+((w-dw)/2).toFixed(3)+' '+((h-dh)/2).toFixed(3)+' cm /Im0 Do Q';obj(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+content+' 0 R >>');obj(im,['<< /Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.data.length+' >>\nstream\n',p.data,'\nendstream']);obj(content,'<< /Length '+enc.encode(cmd).length+' >>\nstream\n'+cmd+'\nendstream')});
 let start=len;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');return {blob:new Blob(parts,{type:'application/pdf'}),previews};
}
