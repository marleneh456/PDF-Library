/* Pure geometry for moving and resizing annotations in PDF page coordinates.
   Existing annotations stay in the original normalized storage format. */
(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function bounds(mark){
    let left=1, top=1, right=0, bottom=0;
    for(const p of mark.points){left=Math.min(left,p[0]);right=Math.max(right,p[0]);top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1])}
    return {left,top,right,bottom};
  }
  function paintBounds(mark,w,h){
    const b=bounds(mark);if(mark.type==='note')return b;const rx=Math.max(.5/w,mark.width/2),ry=rx*w/h;
    return {left:clamp(b.left-rx,0,1),right:clamp(b.right+rx,0,1),top:clamp(b.top-ry,0,1),bottom:clamp(b.bottom+ry,0,1)};
  }
  function frameBounds(mark,w,h){
    const b=paintBounds(mark,w,h),pad=5;
    function axis(a,z,dim){
      let length=Math.min(dim,Math.max(28,(z-a)*dim+pad*2));
      let start=clamp((a+z)*dim/2-length/2,0,Math.max(0,dim-length));
      return [start,length];
    }
    const [left,width]=axis(b.left,b.right,w),[top,height]=axis(b.top,b.bottom,h);
    return {left,top,width,height};
  }
  // Keep the selection's X on the visible paper and clear of resize handles.
  function closePosition(box,w,h){
    const r=Math.min(19,w/2,h/2),gap=36;
    const {left,top,width,height}=box,right=left+width,bottom=top+height;
    const x=clamp(right,r,w-r),y=clamp(top,r,h-r);
    const choices=[
      [x,top-gap],[right+gap,y],
      [x,bottom+gap],[left-gap,y]
    ];
    const fits=([cx,cy])=>cx>=r&&cx<=w-r&&cy>=r&&cy<=h-r;
    // For very large annotations, the button can sit inside the frame instead.
    const [cx,cy]=choices.find(fits)||[
      clamp(right-gap,r,w-r),clamp(top+gap,r,h-r)
    ];
    return {left:cx-left,top:cy-top};
  }
  function move(mark,dx,dy){
    const b=bounds(mark);
    dx=clamp(dx,-b.left,1-b.right);dy=clamp(dy,-b.top,1-b.bottom);
    return {...mark,points:mark.points.map(([x,y])=>[clamp(x+dx,0,1),clamp(y+dy,0,1)])};
  }
  function endpoint(mark,handle,dx,dy){
    const index=handle==='p0'?0:mark.points.length-1;
    return {...mark,points:mark.points.map(([x,y],i)=>i===index?[clamp(x+dx,0,1),clamp(y+dy,0,1)]:[x,y])};
  }
  function resize(mark,handle,dx,dy,w,h){
    if(Math.abs(dx)<1e-10&&Math.abs(dy)<1e-10)return mark;
    if(handle==='p0'||handle==='p1')return endpoint(mark,handle,dx,dy);
    if(handle==='move')return move(mark,dx,dy);
    const b=paintBounds(mark,w,h),b0=bounds(mark);
    let {left,top,right,bottom}=b;
    const oldW=Math.max(1e-6,right-left),oldH=Math.max(1e-6,bottom-top);
    // Keep the opposite edge fixed. The box cannot invert or leave the page.
    const minW=Math.min(oldW,mark.type==='note'?.12:Math.max(2/w,mark.width*.25)),minH=Math.min(oldH,mark.type==='note'?.08:Math.max(2/h,mark.width*w/h*.25));
    if(handle.includes('w'))left=clamp(left+dx,0,right-minW);
    if(handle.includes('e'))right=clamp(right+dx,left+minW,1);
    if(handle.includes('n'))top=clamp(top+dy,0,bottom-minH);
    if(handle.includes('s'))bottom=clamp(bottom+dy,top+minH,1);
    const sx=(right-left)/oldW,sy=(bottom-top)/oldH;
    let stroke=mark.width;
    // A flat highlighter stroke resizes in BOTH directions: its length and
    // thickness can be changed. Pen drawings use the same proportional rule.
    if(mark.type==='pen'||mark.type==='highlight'){
      const geomW=(b0.right-b0.left)*w,geomH=(b0.bottom-b0.top)*h;
      let strokeScale=geomW>2*geomH?sy:geomH>2*geomW?sx:Math.sqrt(sx*sy);
      stroke=clamp(stroke*strokeScale,.0005,.1);
    }
    return {...mark,width:stroke,points:mark.points.map(([x,y])=>[
      clamp(left+(x-b.left)*sx,0,1),clamp(top+(y-b.top)*sy,0,1)
    ])};
  }
  function containsShape(mark,p){
    if(mark.type!=='rect'&&mark.type!=='circle'&&mark.type!=='note')return false;
    const b=bounds(mark);
    if(mark.type==='rect'||mark.type==='note')return p[0]>=b.left&&p[0]<=b.right&&p[1]>=b.top&&p[1]<=b.bottom;
    const rx=(b.right-b.left)/2,ry=(b.bottom-b.top)/2;
    if(!rx||!ry)return false;
    return ((p[0]-(b.right+b.left)/2)/rx)**2+((p[1]-(b.bottom+b.top)/2)/ry)**2<=1;
  }
  function pick(marks,p,w,h,hit){
    // Prioritize an actual stroke over the empty center of a hollow shape.
    for(let i=marks.length-1;i>=0;i--)if(hit(marks[i],p,w,h))return i;
    for(let i=marks.length-1;i>=0;i--)if(containsShape(marks[i],p))return i;
    return -1;
  }
  root.LeafAnnotationEdit={bounds,paintBounds,frameBounds,closePosition,move,resize,endpoint,containsShape,pick};
})(typeof globalThis!=='undefined'?globalThis:window);
