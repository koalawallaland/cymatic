/* Living photographs: KT's stills, with hand-authored approximate scene depth.
   No generated pixels/content or camera permissions. Original <img> is the fallback. */
(() => {
  'use strict';
  const scenes = {
    'tea-table.webp': (g, w, h, poly, gradient) => {
      // Horizon, successive slopes, the room and its much nearer furnishings.
      gradient(0, 0, 0, 1, [[0,.03],[.43,.05],[.52,.16],[.60,.34],[.73,.53],[1,.77]]);
      poly(.18, [[0,354],[68,353],[124,377],[169,367],[220,388],[268,392],[328,369],[390,365],[459,351],[555,363],[576,430],[576,768],[0,768]]);
      poly(.36, [[0,420],[59,408],[100,421],[154,413],[218,430],[263,426],[310,414],[350,406],[410,394],[464,372],[505,365],[548,366],[576,400],[576,768],[0,768]]);
      poly(.49, [[0,456],[288,464],[548,547],[576,560],[576,768],[0,768]]);
      poly(.66, [[0,548],[576,548],[576,768],[0,768]]);
      poly(.88, [[0,0],[15,0],[23,518],[0,530]]);
      poly(.91, [[558,0],[576,0],[576,768],[530,768],[530,591],[547,357]]);
      poly(.95, [[0,516],[43,515],[89,519],[140,526],[185,542],[209,582],[220,638],[201,690],[165,732],[132,768],[0,768]]);
      poly(.84, [[226,502],[419,505],[468,559],[471,594],[344,594],[430,733],[385,768],[362,768],[369,739],[239,738],[218,768],[192,768],[212,703],[361,703],[274,595],[193,594],[193,565]]);
      poly(.92, [[241,503],[276,500],[278,486],[265,481],[259,475],[280,463],[280,455],[290,440],[300,431],[317,427],[334,427],[350,437],[358,449],[362,466],[395,464],[400,476],[425,476],[427,523],[419,537],[395,546],[279,550],[258,540],[266,522],[242,521]]);
    },
    'lantern-teahouse.webp': (g, w, h, poly, gradient) => {
      gradient(0,0,0,1,[[0,.05],[.35,.13],[.63,.29],[1,.70]]);
      poly(.21, [[0,337],[86,283],[138,251],[145,216],[215,198],[230,198],[255,161],[311,129],[369,91],[422,62],[605,22],[768,8],[768,576],[0,576]]);
      poly(.37, [[222,210],[252,175],[310,147],[373,104],[426,65],[630,20],[755,18],[768,169],[674,215],[676,331],[628,369],[511,377],[340,391],[230,370]]);
      poly(.47, [[0,335],[71,308],[138,321],[200,323],[260,351],[302,381],[334,414],[258,480],[0,576]]);
      poly(.58, [[615,258],[673,245],[721,270],[768,289],[768,576],[676,576],[680,389],[622,344]]);
      // Crowd in front; keep the figures coherent across the sway.
      poly(.84, [[0,471],[25,468],[38,482],[50,576],[0,576]]);
      poly(.90, [[201,576],[215,496],[228,462],[247,440],[268,429],[284,435],[302,460],[315,479],[340,481],[357,458],[354,427],[351,403],[371,377],[397,374],[422,386],[437,410],[443,453],[469,475],[494,519],[504,576]]);
      poly(.76, [[470,576],[474,503],[486,455],[482,431],[495,404],[519,398],[540,410],[552,443],[557,465],[573,424],[575,393],[588,353],[605,341],[621,352],[632,378],[641,405],[666,423],[679,576]]);
      poly(.90, [[539,576],[551,516],[560,488],[549,470],[549,451],[568,423],[593,414],[618,428],[635,444],[634,477],[647,508],[665,576]]);
      poly(.82, [[647,576],[657,497],[665,465],[661,444],[680,409],[695,396],[705,367],[715,340],[738,330],[768,337],[768,576]]);
    },
    'hill-at-night.webp': (g, w, h, poly, gradient) => {
      gradient(0,0,0,1,[[0,.04],[.40,.12],[.71,.23],[1,.66]]);
      poly(.27, [[191,313],[205,292],[284,274],[305,244],[335,235],[368,197],[402,192],[445,198],[472,212],[505,238],[505,429],[204,429]]);
      poly(.44, [[377,309],[492,300],[510,347],[505,440],[340,439],[342,386]]);
      poly(.78, [[445,111],[501,145],[565,151],[611,146],[656,188],[750,217],[768,234],[768,576],[590,576],[570,438],[490,421],[487,267]]);
      poly(.68, [[0,480],[124,465],[216,460],[287,423],[362,410],[434,427],[502,444],[600,440],[768,485],[768,576],[0,576]]);
    }
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // Where each walk-in heads (image UV), and whether the scene has lantern light to breathe.
  const LOOK = {
    'tea-table.webp': {focus:[.5,.6], glow:0},
    'lantern-teahouse.webp': {focus:[.48,.42], glow:1},
    'hill-at-night.webp': {focus:[.55,.45], glow:1},
    default: {focus:[.5,.5], glow:0}
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !reduced.matches;
  const views = [];
  const color = n => 'rgb(' + [n,n,n].map(v => Math.round(v*255)).join(',') + ')';

  function depthMap(key) {
    const canvas = document.createElement('canvas');
    const tea = key === 'tea-table.webp';
    const w = canvas.width = tea ? 576 : 768;
    const h = canvas.height = tea ? 768 : 576;
    const g = canvas.getContext('2d');
    const poly = (depth, points) => {
      g.fillStyle = color(depth);
      g.beginPath(); points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
      g.closePath(); g.fill();
    };
    const gradient = (x0,y0,x1,y1,stops) => {
      const fill = g.createLinearGradient(x0*w,y0*h,x1*w,y1*h);
      stops.forEach(([stop,depth]) => fill.addColorStop(stop,color(depth)));
      g.fillStyle = fill; g.fillRect(0,0,w,h);
    };
    scenes[key](g,w,h,poly,gradient);
    // Feather transitions to avoid aggressively pulling silhouette edges apart.
    const smooth = document.createElement('canvas');
    smooth.width = w; smooth.height = h;
    const ctx = smooth.getContext('2d');
    ctx.drawImage(canvas,0,0);
    ctx.filter = 'blur(3px)';
    ctx.drawImage(canvas,0,0);
    return smooth;
  }

  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power'});
    if (!gl) throw Error('WebGL unavailable');
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s,source); gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    };
    const vert = shader(gl.VERTEX_SHADER, 'attribute vec2 aPos; varying vec2 vUv; void main(){gl_Position=vec4(aPos,0.,1.);vUv=vec2((aPos.x+1.)*.5,(1.-aPos.y)*.5);}');
    const frag = shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uPhoto, uDepth;
      uniform vec2 uScale,uOffset,uShift,uFocus;
      uniform float uDolly,uTime,uGlow;
      void main(){
        vec2 uv=uOffset+(vUv-.5)*uScale+.5;
        // March from the near layer toward the far layer. The first depth
        // intersection approximately preserves foreground occlusion.
        float layer=1.;
        float previous=1.;
        // Side-to-side parallax plus a slow walk toward the focus: near layers move and grow more than far ones.
        vec2 dir=uShift+(uFocus-uv)*uDolly;
        vec2 p=uv+dir;
        for(int i=0;i<16;i++){
          float z=1.-float(i)/15.;
          vec2 candidate=uv+dir*z;
          float depth=texture2D(uDepth,clamp(candidate,0.,1.)).r;
          float gap=z-depth;
          if(gap<=0.){
            float f=clamp(previous/max(previous-gap,.0001),0.,1.);
            layer=z+(1.-f)/15.;
            p=uv+dir*clamp(layer,0.,1.);
            break;
          }
          previous=gap;
          p=candidate;
        }
        p=clamp(p,0.,1.);
        vec4 col=texture2D(uPhoto,p);
        // Night scenes: each lantern's light breathes on its own; far air holds a faint warm haze that drifts.
        float lum=dot(col.rgb,vec3(.299,.587,.114));
        float warm=smoothstep(.12,.35,col.r-col.b)*smoothstep(.35,.75,lum)*uGlow;
        float cell=fract(sin(dot(floor(p*vec2(36.,28.)),vec2(12.9898,78.233)))*43758.5453);
        col.rgb*=1.+warm*(.07*sin(uTime*(2.3+cell*3.1)+cell*6.283)+.03*sin(uTime*11.+cell*40.));
        float far=1.-texture2D(uDepth,p).r;
        // Kept off near-black sky so the night stays dark.
        col.rgb+=vec3(.03,.018,.01)*uGlow*far*far*smoothstep(.03,.18,lum)*(.55+.45*sin(p.x*7.+p.y*3.+uTime*.21));
        gl_FragColor=col;
      }`);
    const program = gl.createProgram();
    gl.attachShader(program,vert); gl.attachShader(program,frag); gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vert); gl.deleteShader(frag); gl.useProgram(program);
    const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,'aPos');
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const locations={};
    ['uPhoto','uDepth','uScale','uOffset','uShift','uFocus','uDolly','uTime','uGlow'].forEach(n => locations[n]=gl.getUniformLocation(program,n));
    const textures=[gl.createTexture(),gl.createTexture()];
    const upload=(i,src)=>{
      gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,textures[i]);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    };
    gl.uniform1i(locations.uPhoto,0); gl.uniform1i(locations.uDepth,1);
    return {
      load(img,map){upload(0,img); upload(1,map);},
      render(scale,offset,x,y,look){
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform2f(locations.uScale,...scale); gl.uniform2f(locations.uOffset,...offset);
        gl.uniform2f(locations.uShift,x,y);
        gl.uniform2f(locations.uFocus,...look.focus); gl.uniform1f(locations.uDolly,look.dolly);
        gl.uniform1f(locations.uTime,look.time); gl.uniform1f(locations.uGlow,look.glow);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
    };
  }

  function updateControls(){
    views.forEach(view => {
      view.controls.hidden = !view.hasPhoto || view.failed;
      view.button.setAttribute('aria-pressed',String(enabled));
      view.button.querySelector('[lang=en]').textContent=enabled?'Pause movement':'Enable movement';
      view.button.querySelector('[lang=zh-Hant]').textContent=enabled?'暫停動態':'啟用動態';
      view.frame.classList.toggle('depth-interactive',enabled&&view.hasPhoto&&!view.failed);
      if(enabled&&view.hasPhoto&&!view.failed){
        view.frame.tabIndex=0; view.frame.setAttribute('aria-describedby',view.hint.id);
      }else{
        view.frame.removeAttribute('tabindex'); view.frame.removeAttribute('aria-describedby');
        view.canvas.hidden=true;
      }
    });
  }

  function setup(frame, img, controls, cover) {
    if (!frame || !img || !controls) return;
    const canvas=document.createElement('canvas');
    canvas.className='depth-canvas'; canvas.hidden=true; canvas.setAttribute('aria-hidden','true');
    frame.appendChild(canvas);
    const view={frame,canvas,controls,button:controls.querySelector('button'),hint:controls.querySelector('.depth-hint'),hasPhoto:false,ready:false,failed:false,visible:false,x:0,y:0,tx:0,ty:0,active:false,key:'',renderer:null,scale:[1,1],offset:[0,0]};
    views.push(view);
    function layout(){
      const r=img.getBoundingClientRect();
      if(!r.width||!r.height||!img.naturalWidth) return;
      const b=frame.getBoundingClientRect(), aspect=img.naturalWidth/img.naturalHeight;
      let width=r.width,height=r.height,sx=1,sy=1,ox=0,oy=0;
      if(cover){
        const fit=Math.max(width/img.naturalWidth,height/img.naturalHeight);
        sx=width/(img.naturalWidth*fit); sy=height/(img.naturalHeight*fit);
        oy=(1-sy)*.17; // Same 50% 67% crop as the original CSS.
      }else if(width/height>aspect) width=height*aspect;
      else height=width/aspect;
      Object.assign(canvas.style,{left:(r.left-b.left+(r.width-width)/2)+'px',top:(r.top-b.top+(r.height-height)/2)+'px',width:width+'px',height:height+'px'});
      const pixelScale=Math.min(devicePixelRatio||1,1.5,1200/Math.max(width,height));
      canvas.width=Math.max(1,Math.round(width*pixelScale));
      canvas.height=Math.max(1,Math.round(height*pixelScale));
      view.scale=[sx*.88,sy*.88]; view.offset=[ox,oy]; // 6% edge reserve for the walk-in and sway.
      view.aspect=aspect;
    }
    function sync(){
      const key=(img.getAttribute('src')||'').split('/').pop().split('?')[0];
      view.hasPhoto=!img.hidden&&Boolean(scenes[key]);
      view.ready=false;
      if(!view.hasPhoto){canvas.hidden=true;updateControls();return;}
      if(!img.complete||!img.naturalWidth){canvas.hidden=true;updateControls();return;}
      if(view.key!==key){
        canvas.hidden=true; view.key=key; view.x=view.y=view.tx=view.ty=0;
        try{
          view.renderer ||= createRenderer(canvas);
          view.renderer.load(img,depthMap(key));
        }catch(e){view.failed=true;console.warn('Living photograph unavailable:',e.message);}
      }
      view.ready=!view.failed; layout(); updateControls();
    }
    canvas.addEventListener('webglcontextlost',()=>{view.failed=true;updateControls();});
    img.addEventListener('load',sync);
    new MutationObserver(sync).observe(img,{attributes:true,attributeFilter:['src','hidden']});
    new ResizeObserver(layout).observe(frame);
    new IntersectionObserver(entries=>{
      view.visible=entries[0].isIntersecting;
      if(!view.visible){view.active=false;view.tx=view.ty=0;}
    },{rootMargin:'20px'}).observe(frame);
    view.button.addEventListener('click',()=>{
      enabled=!enabled; views.forEach(v=>{v.active=false;v.tx=v.ty=v.x=v.y=0;});updateControls();
    });
    function point(event){
      const r=frame.getBoundingClientRect();
      view.tx=clamp((event.clientX-r.left)/r.width*2-1,-1,1);
      view.ty=clamp((event.clientY-r.top)/r.height*2-1,-1,1);
      view.active=true;
    }
    frame.addEventListener('pointermove',event=>{
      if(!enabled||!view.hasPhoto||view.failed)return;
      if(event.pointerType==='mouse'||event.buttons===1||view.dragging)point(event);
    });
    frame.addEventListener('pointerdown',event=>{
      if(!enabled||!view.hasPhoto||view.failed||event.pointerType==='mouse')return;
      view.dragging=true;point(event);
    });
    const release=()=>{view.dragging=false;view.active=false;view.tx=view.ty=0;};
    frame.addEventListener('pointerleave',release);
    frame.addEventListener('pointerup',release);
    frame.addEventListener('pointercancel',release);
    frame.addEventListener('blur',release);
    frame.addEventListener('keydown',event=>{
      if(!enabled||!view.hasPhoto||view.failed)return;
      const delta={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,-.3],ArrowDown:[0,.3]}[event.key];
      if(!delta&&event.key!=='Escape')return;
      event.preventDefault();
      if(!delta){release();return;}
      view.active=true;view.tx=clamp(view.tx+delta[0],-1,1);view.ty=clamp(view.ty+delta[1],-1,1);
    });
    sync();
  }
  setup(document.querySelector('.cover-depth-frame'),document.querySelector('.original-cover img'),document.getElementById('cover-depth-controls'),true);
  setup(document.querySelector('.memory-screen'),document.getElementById('memory-image'),document.getElementById('memory-depth-controls'),false);
  reduced.addEventListener('change',event=>{if(event.matches){enabled=false;updateControls();}});
  let last=0;
  function tick(now){
    requestAnimationFrame(tick);
    if(document.hidden||!enabled||now-last<32)return;
    const dt=Math.min(100,now-last);last=now;
    for(const v of views){
      if(!v.visible||!v.hasPhoto||!v.ready||v.failed||!v.renderer||!v.key)continue;
      const idleX=Math.sin(now*.00043)*.26+Math.sin(now*.00017)*.13;
      const idleY=Math.cos(now*.00031)*.18;
      const ease=1-Math.exp(-dt/190);
      v.x+=((v.active?v.tx:idleX)-v.x)*ease;
      v.y+=((v.active?v.ty:idleY)-v.y)*ease;
      // Shift is in original-image UV, not CSS pixels. Keep it inside the overscan.
      const x=v.x*.04*Math.min(1,1/v.aspect)*v.scale[0];
      const y=v.y*.04*Math.min(1,v.aspect)*v.scale[1];
      // A slow step in and back, about 22 s each way, like standing there and drifting toward what you're looking at.
      const look=LOOK[v.key]||LOOK.default;
      const dolly=(.5-.5*Math.cos(now*2*Math.PI/44000))*.04;
      v.renderer.render(v.scale,v.offset,x,y,{focus:look.focus,glow:look.glow,dolly,time:now/1000});
      v.canvas.hidden=false;
    }
  }
  requestAnimationFrame(tick);
})();
