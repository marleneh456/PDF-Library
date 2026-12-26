/* Sticky notes use the same page-normalized annotation model as ink.
   All text is plain text; the canvas draws an identical note for the reader,
   the page-turn texture, and the exported annotated PDF. */
(function(root){
  'use strict';
  const MAX_TEXT=4000, DEFAULT_COLOR='#f9e39a', DEFAULT_SIZE=13;
  const palette=[['Butter yellow','#f9e39a'],['Rose pink','#f6c3d2'],['Mint green','#cce8bc'],['Sky blue','#c5e5f7'],['Lavender','#e4d4f8'],['Peach','#f8cba6']];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const isPoint=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
  const validColor=c=>typeof c==='string'&&/^#[a-f\d]{6}$/i.test(c);
  function clean(note){
    if(!note||note.type!=='note'||!Array.isArray(note.points)||note.points.length!==2||!note.points.every(isPoint))return null;
    const [[x1,y1],[x2,y2]]=note.points,left=Math.min(x1,x2),right=Math.max(x1,x2),top=Math.min(y1,y2),bottom=Math.max(y1,y2);
    if(right-left<.005||bottom-top<.005)return null;
    return {type:'note',color:validColor(note.color)?note.color:DEFAULT_COLOR,width:.002,
      points:[[left,top],[right,bottom]],text:typeof note.text==='string'?note.text.slice(0,MAX_TEXT):'',
      fontSize:clamp(Number.isFinite(note.fontSize)?note.fontSize:DEFAULT_SIZE,9,26)};
  }
  function create(point,pageW,pageH,end=null){
    let w=.41,h=clamp(w*pageW/Math.max(1,pageH),.18,.45),left=point[0],top=point[1];
    if(end&&Math.abs(end[0]-point[0])*pageW>35&&Math.abs(end[1]-point[1])*pageH>28){
      w=Math.max(.12,Math.abs(end[0]-point[0]));h=Math.max(.08,Math.abs(end[1]-point[1]));
      left=Math.min(point[0],end[0]);top=Math.min(point[1],end[1]);
    }
    left=clamp(left,0,1-w);top=clamp(top,0,1-h);
    return {type:'note',color:DEFAULT_COLOR,width:.002,points:[[left,top],[left+w,top+h]],text:'',fontSize:DEFAULT_SIZE};
  }
  function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
  function textColor(color){
    const lum=rgb(validColor(color)?color:DEFAULT_COLOR).map(c=>{const v=c/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
    return .2126*lum[0]+.7152*lum[1]+.0722*lum[2]>.22?'#282e2a':'#ffffff';
  }
  function shade(color,factor){const [r,g,b]=rgb(color);return 'rgb('+[r,g,b].map(x=>Math.round(x*factor)).join(',')+')'}
  function hit(note,p){const [[x1,y1],[x2,y2]]=note.points;return p[0]>=Math.min(x1,x2)&&p[0]<=Math.max(x1,x2)&&p[1]>=Math.min(y1,y2)&&p[1]<=Math.max(y1,y2)}
  function wrap(ctx,text,maxWidth,maxLines){
    if(maxWidth<=0||maxLines<=0||!text)return {lines:[],overflow:!!text};
    const lines=[];let overflow=false;
    // Preserve line breaks and split very long unbroken words when required.
    function add(line){if(lines.length>=maxLines){overflow=true;return false}lines.push(line);return true}
    const paras=text.replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n');
    outer:for(const para of paras){
      if(!para){if(!add(''))break;continue}
      const tokens=para.match(/\S+| +/gu)||[];let line='';
      for(const token of tokens){
        if(/^ +$/.test(token)){if(line)line+=token;continue}
        if(ctx.measureText(line+token).width<=maxWidth){line+=token;continue}
        if(line.trimEnd()){if(!add(line.trimEnd()))break outer;line=''}
        if(ctx.measureText(token).width<=maxWidth){line=token;continue}
        // Unicode code points prevent splitting surrogate pairs.
        for(const ch of Array.from(token)){
          if(line&&ctx.measureText(line+ch).width>maxWidth){if(!add(line))break outer;line=''}
          if(ctx.measureText(ch).width>maxWidth){overflow=true;break outer}
          line+=ch;
        }
      }
      if(!add(line.trimEnd()))break;
    }
    if(overflow&&lines.length){
      const index=lines.length-1,chars=Array.from(lines[index]),ellipsis='…';
      while(chars.length&&ctx.measureText(chars.join('')+ellipsis).width>maxWidth)chars.pop();
      lines[index]=ctx.measureText(ellipsis).width<=maxWidth?chars.join('').trimEnd()+ellipsis:'';
    }
    return {lines,overflow};
  }
  function contentBox(note,w,h){
    const [[nx,ny],[ex,ey]]=note.points, x=nx*w,y=ny*h,bw=(ex-nx)*w,bh=(ey-ny)*h,unit=w/360;
    const padding=Math.min(8*unit,bw*.13,bh*.13),font=Math.max(.5,note.fontSize*unit);
    return {x:x+padding,y:y+padding,width:Math.max(0,bw-2*padding),height:Math.max(0,bh-2*padding),font,lineHeight:font*1.28};
  }
  function draw(ctx,raw,w,h){
    const note=clean(raw);if(!note)return;
    const [[nx,ny],[ex,ey]]=note.points,x=nx*w,y=ny*h,bw=(ex-nx)*w,bh=(ey-ny)*h;
    const unit=w/360,fold=Math.min(12*unit,bw*.16,bh*.16);
    ctx.save();ctx.globalAlpha=1;
    ctx.shadowColor='rgba(40,43,31,.23)';ctx.shadowBlur=3.6*unit;ctx.shadowOffsetX=.8*unit;ctx.shadowOffsetY=2.5*unit;
    ctx.fillStyle=note.color;ctx.fillRect(x,y,bw,bh);
    ctx.shadowColor='rgba(0,0,0,0)';ctx.shadowBlur=0;ctx.shadowOffsetX=ctx.shadowOffsetY=0;
    // The small folded corner makes the note look like a paper slip, not a box.
    ctx.beginPath();ctx.moveTo(x+bw-fold,y+bh);ctx.lineTo(x+bw-fold,y+bh-fold);ctx.lineTo(x+bw,y+bh-fold);ctx.closePath();ctx.fillStyle=shade(note.color,.86);ctx.fill();
    ctx.strokeStyle=shade(note.color,.89);ctx.lineWidth=Math.max(.5,unit*.5);ctx.strokeRect(x+ctx.lineWidth/2,y+ctx.lineWidth/2,Math.max(0,bw-ctx.lineWidth),Math.max(0,bh-ctx.lineWidth));
    const box=contentBox(note,w,h),font=box.font,lh=box.lineHeight;
    const maxLines=Math.max(0,Math.floor(box.height/lh));
    ctx.beginPath();ctx.rect(box.x,box.y,box.width,box.height);ctx.clip();
    ctx.font=font+'px Arial, sans-serif';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=textColor(note.color);
    const result=wrap(ctx,note.text,box.width,maxLines);
    result.lines.forEach((line,i)=>ctx.fillText(line,box.x,box.y+i*lh));
    ctx.restore();
  }
  root.LeafStickyNotes={MAX_TEXT,DEFAULT_COLOR,DEFAULT_SIZE,palette,clean,create,hit,wrap,draw,textColor,contentBox};
})(typeof globalThis!=='undefined'?globalThis:window);
