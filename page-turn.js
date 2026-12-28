/* Leaf's flexible-paper and rigid hardback page turns.
 * A tessellated sheet curls in 3D, with separate front/back page textures,
 * perspective projection, lighting and a moving contact shadow.
 * Canvas 2D mesh fallback supports browsers without WebGL.
 */
(function(root){
  'use strict';
  const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  const mix=(a,b,t)=>a+(b-a)*t;

  // The arc is integrated along its length: distance between adjacent paper
  // points stays nearly constant, instead of stretching the page as it turns.
  // A small row-dependent delay lifts a corner ahead of the rest of the sheet.
  function geometry(p,o,cols=48,rows=12){
    const {width:W,height:H,hinge,top,direction,corner=.65}=o;
    const act=Math.sin(PI*clamp(p,0,1)), samples=[];
    // A hard board has exactly one hinge angle and no longitudinal bow.
    // The center plane is also used for its projected contact shadow.
    if(o.material==='cover'){
      const angle=PI*clamp(p,0,1),ca=Math.cos(angle),sa=Math.sin(angle);
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows;
        samples.push({x:hinge+direction*W*u*ca,y:top+v*H,z:W*u*sa,u,v,angle});
      }
      return samples;
    }
    for(let j=0;j<=rows;j++){
      const v=j/rows;
      const local=clamp(p+(.5-Math.abs(v-corner))*.18*act,0,1);
      const curl=1.48*Math.pow(Math.max(0,Math.sin(PI*local)),.78);
      // Angle at each station from spine to free edge, in radians.
      const tangent=u=>clamp(PI*local+curl*1.68*(u-.50),0,PI);
      let x=0,z=0;
      for(let i=0;i<=cols;i++){
        const u=i/cols;
        if(i){
          const angle=tangent((i-.5)/cols);
          x+=W/cols*Math.cos(angle);
          z+=W/cols*Math.sin(angle);
        }
        // A tiny longitudinal bow: it vanishes at either resting position.
        const bow=(v-.5)*.045*W*act*Math.sin(PI*u);
        samples.push({x:hinge+direction*x,y:top+v*H+bow,z,u,v,angle:tangent(u)});
      }
    }
    return samples;
  }
  function project(v,o){
    const w=Math.max(.42,1-v.z/o.camera);
    return {x:o.canvasWidth*.5+(v.x-o.canvasWidth*.5)/w,
            y:o.canvasHeight*.5+(v.y-o.canvasHeight*.5)/w,z:v.z,u:v.u,v:v.v,angle:v.angle};
  }
  function makeCanvas(cls,layout){
    const c=document.createElement('canvas'); c.className=cls;
    c.width=Math.max(1,Math.round(layout.canvasWidth*layout.pixelRatio));
    c.height=Math.max(1,Math.round(layout.canvasHeight*layout.pixelRatio));
    Object.assign(c.style,{left:-layout.padX+'px',top:-layout.padY+'px',width:layout.canvasWidth+'px',height:layout.canvasHeight+'px'});
    c.setAttribute('aria-hidden','true');
    return c;
  }
  function layoutFor(book,slot,direction,corner){
    const width=slot.clientWidth,height=slot.clientHeight;
    // Outside the book is only a small visual margin, particularly on phones.
    const padX=Math.min(132,Math.ceil(width*.28)),padY=Math.min(108,Math.ceil(height*.20));
    const canvasWidth=book.clientWidth+padX*2,canvasHeight=book.clientHeight+padY*2;
    return {width,height,hinge:padX+slot.offsetLeft+(direction===1?0:width),
      top:padY+slot.offsetTop,direction,corner,padX,padY,canvasWidth,canvasHeight,
      camera:Math.max(width,height)*2.85,
      pixelRatio:Math.max(.65,Math.min(1.75,root.devicePixelRatio||1,Math.sqrt(3500000/(canvasWidth*canvasHeight)))),
      bookWidth:book.clientWidth,bookHeight:book.clientHeight};
  }
  const VS=`
    attribute vec3 aPosition;
    attribute vec2 aUV;
    attribute float aAngle;
    uniform vec2 uSize;
    uniform float uCamera;
    varying vec2 vUV;
    varying float vAngle;
    void main(){
      float w=max(.42,1.-aPosition.z/uCamera);
      vec2 xy=(aPosition.xy-uSize*.5)*vec2(2./uSize.x,-2./uSize.y);
      gl_Position=vec4(xy,-aPosition.z/uCamera,w);
      vUV=aUV; vAngle=aAngle;
    }`;
  const FS=`
    precision mediump float;
    uniform sampler2D uFront;
    uniform sampler2D uBack;
    uniform float uDirection;
    uniform float uActivity;
    varying vec2 vUV;
    varying float vAngle;
    void main(){
      float u=uDirection>0.?vUV.x:1.-vUV.x;
      vec4 tex;
      if(gl_FrontFacing) { tex=texture2D(uFront,vec2(u,vUV.y)); }
      else { tex=texture2D(uBack,vec2(1.-u,vUV.y)); }
      float curve=abs(cos(vAngle));
      float foldX=(curve-.18)*3.6; float fold=exp(-foldX*foldX);
      float rim=1.-smoothstep(0.,.022,min(vUV.x,1.-vUV.x));
      float shade=1.-uActivity*(.19*(1.-curve)+.075*fold+.08*rim);
      float sheenX=(curve-.55)*5.; float sheen=uActivity*.04*exp(-sheenX*sheenX);
      vec3 color=tex.rgb*shade+vec3(sheen*.98,sheen*.94,sheen*.78);
      if(!gl_FrontFacing) color*=mix(vec3(1.),vec3(.955,.953,.934),uActivity);
      gl_FragColor=vec4(color,1.);
    }`;
  function webglRenderer(canvas,o,front,back){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
    if(!gl)throw Error('WebGL not available');
    const cols=56,rows=14;
    function compile(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
    const vert=compile(gl.VERTEX_SHADER,VS),frag=compile(gl.FRAGMENT_SHADER,FS),program=gl.createProgram();
    gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const vertexBuffer=gl.createBuffer(),indexBuffer=gl.createBuffer();
    const data=new Float32Array((cols+1)*(rows+1)*6),indices=[];
    for(let j=0;j<rows;j++){for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+1,d=a+cols+1,c=d+1;
      indices.push(a,d,b,b,d,c);
    }}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,n,offset] of [['aPosition',3,0],['aUV',2,12],['aAngle',1,20]]){
      const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,24,offset);
    }
    const maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    function texture(source,unit,name){
      let image=source,temporary=null;
      if(Math.max(source.width,source.height)>maxTex){
        temporary=document.createElement('canvas');
        const sc=maxTex/Math.max(source.width,source.height);
        temporary.width=Math.max(1,Math.floor(source.width*sc));temporary.height=Math.max(1,Math.floor(source.height*sc));
        temporary.getContext('2d').drawImage(source,0,0,temporary.width,temporary.height);image=temporary;
      }
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.uniform1i(gl.getUniformLocation(program,name),unit);
      if(temporary)temporary.width=temporary.height=0;
      return tex;
    }
    const texF=texture(front,0,'uFront'),texB=texture(back,1,'uBack');
    gl.uniform2f(gl.getUniformLocation(program,'uSize'),o.canvasWidth,o.canvasHeight);
    gl.uniform1f(gl.getUniformLocation(program,'uCamera'),o.camera);
    gl.uniform1f(gl.getUniformLocation(program,'uDirection'),o.direction);
    const active=gl.getUniformLocation(program,'uActivity');
    gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    gl.frontFace(o.direction===1?gl.CCW:gl.CW);
    return {
      draw(p){
        if(gl.isContextLost())throw Error('WebGL context lost');
        const vertices=geometry(p,o,cols,rows);
        let k=0;
        for(const v of vertices){data[k++]=v.x;data[k++]=v.y;data[k++]=v.z;data[k++]=v.u;data[k++]=v.v;data[k++]=v.angle}
        gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
        gl.uniform1f(active,Math.max(0,Math.sin(PI*p)));
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      },
      destroy(){gl.deleteTexture(texF);gl.deleteTexture(texB);gl.deleteBuffer(vertexBuffer);gl.deleteBuffer(indexBuffer);gl.deleteProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);gl.getExtension('WEBGL_lose_context')?.loseContext()}
    };
  }

  // Canvas fallback draws the same curved geometry with affine-mapped texture
  // triangles. Correct face selection and depth ordering preserve the curl.
  function affine(A,B,C,a,b,c){
    const x1=B.x-A.x,y1=B.y-A.y,x2=C.x-A.x,y2=C.y-A.y;
    const det=x1*y2-y1*x2;if(Math.abs(det)<1e-8)return null;
    const dx1=b.x-a.x,dy1=b.y-a.y,dx2=c.x-a.x,dy2=c.y-a.y;
    const m11=(dx1*y2-dx2*y1)/det,m12=(-dx1*x2+dx2*x1)/det;
    const m21=(dy1*y2-dy2*y1)/det,m22=(-dy1*x2+dy2*x1)/det;
    return [m11,m21,m12,m22,a.x-m11*A.x-m12*A.y,a.y-m21*A.x-m22*A.y];
  }
  function canvasRenderer(canvas,o,front,back){
    const ctx=canvas.getContext('2d',{alpha:true}),cols=28,rows=6;
    if(!ctx)throw Error('Canvas not available');
    const sx=canvas.width/o.canvasWidth,sy=canvas.height/o.canvasHeight;
    const triangles=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+1,d=a+cols+1,c=d+1;
      triangles.push([a,d,b],[b,d,c]);
    }
    function triangle(vs,act){
      const [a,b,c]=vs,det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
      if(Math.abs(det)<.03)return;
      const frontSide=det*o.direction<0,image=frontSide?front:back;
      const src=vs.map(v=>({x:((o.direction===1)===frontSide?v.u:1-v.u)*image.width,y:v.v*image.height}));
      const m=affine(src[0],src[1],src[2],a,b,c);if(!m)return;
      // Expand the clip by less than a pixel to eliminate raster seams.
      const cx=(a.x+b.x+c.x)/3,cy=(a.y+b.y+c.y)/3,expand=v=>{
        const mag=Math.hypot(v.x-cx,v.y-cy)||1;
        return [v.x+(v.x-cx)/mag*.50,v.y+(v.y-cy)/mag*.50];
      };
      ctx.save();ctx.beginPath();ctx.moveTo(...expand(a));ctx.lineTo(...expand(b));ctx.lineTo(...expand(c));ctx.closePath();ctx.clip();
      ctx.transform(...m);ctx.drawImage(image,0,0);
      ctx.setTransform(sx,0,0,sy,0,0);
      const angle=(a.angle+b.angle+c.angle)/3,shade=act*(.055+.18*(1-Math.abs(Math.cos(angle)))+(frontSide?0:.045));
      if(shade>.001){ctx.fillStyle='rgba(46,38,22,'+shade.toFixed(3)+')';ctx.fillRect(0,0,o.canvasWidth,o.canvasHeight)}
      ctx.restore();
    }
    return {
      draw(p){
        ctx.setTransform(sx,0,0,sy,0,0);ctx.clearRect(0,0,o.canvasWidth,o.canvasHeight);
        const verts=geometry(p,o,cols,rows).map(v=>project(v,o));
        const sorted=triangles.map(t=>t.map(i=>verts[i])).sort((a,b)=>a.reduce((s,v)=>s+v.z,0)-b.reduce((s,v)=>s+v.z,0));
        const act=Math.sin(PI*p);for(const t of sorted)triangle(t,act);
      },destroy(){}
    };
  }
  // A distinct 3-D hardcover solid. Both rigid faces are separated by
  // the constant board thickness; the six faces rotate about one spine.
  // Canvas projection is intentionally used for this small mesh, including
  // on WebGL-capable phones, so the visible board edges are identical.
  function hardcoverFaces(p,o){
    const a=PI*clamp(p,0,1),ca=Math.cos(a),sa=Math.sin(a),d=o.direction;
    const t=o.thickness??Math.min(9,Math.max(3,o.width*.021)),half=t/2;
    const point=(u,v,side)=>({x:o.hinge+d*(u*o.width*ca-side*half*sa),
      y:o.top+v*o.height,z:u*o.width*sa+side*half*ca,u,v});
    const F=[point(0,0,1),point(1,0,1),point(1,1,1),point(0,1,1)];
    const B=[point(0,0,-1),point(1,0,-1),point(1,1,-1),point(0,1,-1)];
    const normal={x:-d*sa,y:0,z:ca},tangent={x:d*ca,y:0,z:sa};
    const neg=n=>({x:-n.x,y:-n.y,z:-n.z});
    const up={x:0,y:-1,z:0},down={x:0,y:1,z:0};
    const faces=[
      {kind:'front',points:F,n:normal},{kind:'back',points:B,n:neg(normal)},
      {kind:'edge',points:[F[1],B[1],B[2],F[2]],n:tangent},
      {kind:'spine',points:[F[0],B[0],B[3],F[3]],n:neg(tangent)},
      {kind:'top',points:[F[0],F[1],B[1],B[0]],n:up},
      {kind:'bottom',points:[F[3],F[2],B[2],B[3]],n:down}
    ];
    // Only outward-facing surfaces are rendered. Perspective means the exact
    // edge-on moment need not coincide with 90 degrees.
    for(const face of faces){
      const c=face.points.reduce((v,q)=>({x:v.x+q.x/4,y:v.y+q.y/4,z:v.z+q.z/4}),{x:0,y:0,z:0});
      const n=face.n;
      face.visible=n.x*(o.canvasWidth/2-c.x)+n.y*(o.canvasHeight/2-c.y)+n.z*(o.camera-c.z)>0;
      face.depth=c.z;
    }
    return faces;
  }
  function hardcoverRenderer(canvas,o,front,back){
    const ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx)throw Error('Canvas not available');
    const sx=canvas.width/o.canvasWidth,sy=canvas.height/o.canvasHeight;
    function path(points){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath()}
    function edge(face){
      const points=face.points.map(v=>project(v,o));
      path(points);
      const color={edge:'#88806e',spine:'#49483d',top:'#a49b86',bottom:'#504b40'}[face.kind];
      ctx.fillStyle=color;ctx.fill();
      ctx.strokeStyle='rgba(45,42,34,.50)';ctx.lineWidth=.65;ctx.stroke();
      // A narrow highlight on the bound board edge emphasizes its thickness.
      if(face.kind==='edge'||face.kind==='top'){
        ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);ctx.lineTo(points[1].x,points[1].y);
        ctx.strokeStyle='rgba(255,249,222,.45)';ctx.lineWidth=.7;ctx.stroke();
      }
    }
    function textured(face,activity){
      const image=face.kind==='front'?front:back;
      const F=face.points,forward=(o.direction===1)===(face.kind==='front');
      // Perspective-correct sheet texture using a compact affine mesh.
      // A single planar rigid rectangle is never bent into curved strips.
      const cols=16,rows=5,points=[];
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows;
        const q=project({x:F[0].x+(F[1].x-F[0].x)*u,
          y:F[0].y+(F[3].y-F[0].y)*v,
          z:F[0].z+(F[1].z-F[0].z)*u,u,v},o);
        points.push(q);
      }
      const outline=F.map(v=>project(v,o));
      ctx.save();path(outline);ctx.clip();
      function triangle(a,b,c){
        const vs=[a,b,c],coords=vs.map(v=>({x:(forward?v.u:1-v.u)*image.width,y:v.v*image.height}));
        const m=affine(coords[0],coords[1],coords[2],a,b,c);if(!m)return;
        // Fractional-pixel expansion avoids seams, while the outer face clip
        // keeps the texture exactly on the flat board.
        const winding=Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
        if(!winding)return;
        const bleed=1.2,edges=vs.map((v,i)=>{
          const q=vs[(i+1)%3],dx=q.x-v.x,dy=q.y-v.y,n=Math.hypot(dx,dy)||1;
          return {x:winding*dy/n,y:-winding*dx/n}
        });
        // Bevel the outward offsets to give each shared edge real overlap,
        // even when perspective makes the triangles very long and narrow.
        const expanded=vs.flatMap((v,i)=>[edges[(i+2)%3],edges[i]].map(n=>({x:v.x+n.x*bleed,y:v.y+n.y*bleed})));
        ctx.save();path(expanded);ctx.clip();ctx.transform(...m);ctx.drawImage(image,0,0);ctx.restore();
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const k=j*(cols+1)+i;triangle(points[k],points[k+cols+1],points[k+1]);
        triangle(points[k+1],points[k+cols+1],points[k+cols+2]);
      }
      // Hard board lighting is uniform, unlike the curl's travelling fold.
      const shade=activity*(.06+.18*(1-Math.abs(face.n.z)));
      ctx.fillStyle='rgba(36,31,22,'+shade.toFixed(3)+')';
      ctx.fillRect(0,0,o.canvasWidth,o.canvasHeight);
      ctx.restore();
      path(outline);ctx.strokeStyle='rgba(65,57,43,.38)';ctx.lineWidth=.75;ctx.stroke();
    }
    return {
      draw(p){
        ctx.setTransform(sx,0,0,sy,0,0);ctx.clearRect(0,0,o.canvasWidth,o.canvasHeight);
        const activity=Math.sin(PI*p);
        const visible=hardcoverFaces(p,o).filter(f=>f.visible).sort((a,b)=>a.depth-b.depth);
        for(const face of visible){
          if(face.kind==='front'||face.kind==='back')textured(face,activity);else edge(face);
        }
      },destroy(){}
    };
  }
  function drawShadow(canvas,o,p){
    const ctx=canvas.getContext('2d'),sx=canvas.width/o.canvasWidth,sy=canvas.height/o.canvasHeight;
    ctx.setTransform(sx,0,0,sy,0,0);ctx.clearRect(0,0,o.canvasWidth,o.canvasHeight);
    const activity=Math.sin(PI*p);
    if(activity<.005)return;
    const points=geometry(p,o,30,3),stride=31;
    // Shadow falls on the stationary sheets beneath the lifted paper.
    const ground=v=>({x:v.x+v.z*.19,y:v.y+v.z*.105});
    const boundary=[...points.slice(0,stride),...points.slice(-stride).reverse()].map(ground);
    ctx.save();ctx.beginPath();ctx.rect(o.padX,o.padY,o.bookWidth,o.bookHeight);ctx.clip();
    ctx.beginPath();boundary.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();
    const rigid=o.material==='cover';
    ctx.fillStyle='rgba(32,35,25,'+((rigid ? .185 : .125)*activity).toFixed(3)+')';
    ctx.shadowBlur=(rigid?24:18)*sx;ctx.shadowColor='rgba(27,31,23,'+((rigid ? .48 : .38)*activity).toFixed(3)+')';ctx.shadowOffsetX=1*sx;ctx.shadowOffsetY=3*sy;ctx.fill();
    ctx.shadowBlur=0;ctx.shadowOffsetX=ctx.shadowOffsetY=0;
    // A concentrated strip of contact shadow near the bend/spine.
    const ridge=Math.min(o.canvasWidth-10,Math.max(10,o.hinge+o.direction*o.width*.13*Math.cos(PI*p)));
    const half=Math.max(14,o.width*.12);
    const grad=ctx.createLinearGradient(ridge-half,0,ridge+half,0);
    grad.addColorStop(0,'rgba(34,29,21,0)');grad.addColorStop(.5,'rgba(34,29,21,'+(.15*activity).toFixed(3)+')');grad.addColorStop(1,'rgba(34,29,21,0)');
    ctx.fillStyle=grad;ctx.fillRect(ridge-half,o.top,half*2,o.height);ctx.restore();
  }
  async function play(book,{slot,front,back,direction=1,corner=.65,material='paper',duration=material==='cover'?1080:880}){
    if(!slot||!front||!back)return;
    const o={...layoutFor(book,slot,direction,corner),material};
    const overlay=document.createElement('div');overlay.className='paper-turn-layer'+(material==='cover'?' hardcover-turn-layer':'');
    const shadow=makeCanvas('paper-turn-shadow',o);let surface=makeCanvas('paper-turn-surface',o),renderer=null;
    overlay.append(shadow,surface);book.append(overlay);
    const stage=book.closest('.stage');stage?.classList.add('paper-turning');
    function fallback(){
      try{renderer?.destroy()}catch{}
      const newSurface=makeCanvas('paper-turn-surface',o);surface.replaceWith(newSurface);surface=newSurface;
      renderer=canvasRenderer(surface,o,front,back);
    }
    try{
      if(material==='cover')renderer=hardcoverRenderer(surface,o,front,back);
      else{try{renderer=webglRenderer(surface,o,front,back)}catch{fallback()}}
      const draw=p=>{try{renderer.draw(p)}catch(error){if(material==='cover')throw error;fallback();renderer.draw(p)}drawShadow(shadow,o,p)};
      draw(0);
      await new Promise(resolve=>{
        let start=null,done=false,frameId=0;
        const end=()=>{if(done)return;done=true;cancelAnimationFrame(frameId);clearTimeout(timeout);resolve()};
        const timeout=setTimeout(end,duration+650);
        function step(now){
          if(done)return;if(start===null)start=now;
          const t=clamp((now-start)/duration,0,1);
          try{draw(ease(t))}catch(error){console.warn('Leaf page turn ended early:',error);end();return}
          if(t<1)frameId=requestAnimationFrame(step);else end();
        }
        frameId=requestAnimationFrame(step);
      });
    }catch(error){console.warn('Leaf page turn unavailable:',error)}
    finally{
      try{renderer?.destroy()}catch{}
      overlay.remove();stage?.classList.remove('paper-turning');
      surface.width=surface.height=shadow.width=shadow.height=0;
    }
  }
  root.LeafPageTurn={play,geometry,project,affine,hardcoverFaces};
})(typeof globalThis!=='undefined'?globalThis:window);
