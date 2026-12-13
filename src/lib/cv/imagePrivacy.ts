export async function prepare(file:File) {
  if(!file.type.startsWith('image/') || file.size>15*1024*1024)
    throw Error('Choose an image under 15 MB.');
  const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>{
    throw Error('This photo could not be read. Try a JPEG or PNG.');
  });
  try {
    const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for (const quality of [.86,.74,.6,.45]) {
      const image=canvas.toDataURL('image/jpeg',quality);
      if(image.startsWith('data:image/jpeg;base64,') && image.length<1500000) return {image,canvas};
    }
    throw Error('Use a smaller photo.');
  } finally { bitmap.close(); }
}
