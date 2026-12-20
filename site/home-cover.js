(() => {
  const opening = document.querySelector('.opening');
  const cover = document.querySelector('.hero');
  const replay = document.querySelector('.intro-replay');
  if (!opening || !cover) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const content = [...document.querySelectorAll('body > header, body > main, body > footer, body > .skip-link')];
  const note = document.querySelector('.hero-note p');
  const printReplay = document.querySelector('.print-replay');
  const text = note.textContent;
  let timers = [], frame = 0, printFrame = 0, running = false, arrivalTimer;
  const canvas = opening.querySelector('canvas');
  // A continuous noise field erodes the cover from its centre, with a soft organic edge.
  let gl, program;
  try {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (gl) {
      const shader = (type, source) => {
        const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error('Shader unavailable');
        return s;
      };
      program = gl.createProgram();
      gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}'));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;
        uniform vec2 resolution; uniform float progress;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
        float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<5;i++){n+=a*noise(p);p=p*2.03+vec2(3.1,7.2);a*=.5;}return n;}
        void main(){vec2 uv=gl_FragCoord.xy/resolution;float aspect=resolution.x/resolution.y;
          vec2 p=(uv-.5)*vec2(aspect,1.);float d=length(p)/length(vec2(aspect,1.));
          float field=d+fbm(p*5.7)*.24+noise(p*160.)*.018;
          float edge=progress*.97-.18;float alpha=smoothstep(edge-.018,edge+.018,field);
          gl_FragColor=vec4(vec3(.082),alpha);}`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Program unavailable');
      gl.useProgram(program);
      const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
      const pos = gl.getAttribLocation(program, 'pos'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    }
  } catch { gl = null; }
  const paint = progress => {
    if (!gl) {
      canvas.style.background = '#151515';
      canvas.style.maskImage = progress === 0 ? 'none' : `radial-gradient(ellipse at center, transparent ${progress*155}%, #000 ${progress*155+12}%)`;
      return;
    }
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(innerWidth*ratio), height = Math.round(innerHeight*ratio);
    if (canvas.width !== width || canvas.height !== height) {canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
    canvas.style.background = 'transparent';
    gl.uniform2f(gl.getUniformLocation(program,'resolution'), width,height);
    gl.uniform1f(gl.getUniformLocation(program,'progress'), progress);
    gl.drawArrays(gl.TRIANGLES,0,6);
  };
  const print = () => {
    cancelAnimationFrame(printFrame);
    note.classList.remove('print-complete');
    note.replaceChildren();
    const source = document.createElement('span'); source.className='print-source'; source.textContent=text;
    const ghost = document.createElement('span'); ghost.className='print-ghost'; ghost.textContent=text; ghost.setAttribute('aria-hidden','true');
    const output = document.createElement('span'); output.className='print-output'; output.setAttribute('aria-hidden','true');
    note.append(source, ghost, output);
    const start=performance.now();
    const tick = now => {
      const count=Math.min(text.length,Math.floor((now-start)/19));
      output.textContent=text.slice(0,count);
      if(count<text.length) printFrame=requestAnimationFrame(tick);
      else note.classList.add('print-complete');
    };
    printFrame=requestAnimationFrame(tick);
  };
  new MutationObserver(() => {
    if (+cover.style.getPropertyValue('--hero-progress') <= .02) return;
    if (!note.classList.contains('print-complete') && note.querySelector('.print-output')) {
      cancelAnimationFrame(printFrame);
      note.textContent=text;
      note.classList.add('print-complete');
    }
  }).observe(cover,{attributes:true,attributeFilter:['style']});
  const enter = () => {
    clearTimeout(arrivalTimer);
    cover.classList.remove('is-arriving'); void cover.offsetWidth; cover.classList.add('is-arriving');
    arrivalTimer=setTimeout(()=>cover.classList.remove('is-arriving'),1500);
  };
  const finish = () => {
    timers.forEach(clearTimeout); timers=[]; cancelAnimationFrame(frame);
    opening.hidden=true; content.forEach(node=>{node.inert=false;});
    document.documentElement.style.overflow='';
    if(opening.contains(document.activeElement)) replay.focus({preventScroll:true});
    running=false;
  };
  const play = () => {
    if(running || reduced.matches) return;
    cover.classList.remove("skip-formation"); running=true; opening.classList.remove('is-dissolving'); opening.hidden=false;
    paint(0); cover.classList.remove('is-arriving');
    const word=opening.querySelector('.opening-word span');word.textContent='';
    [...'Hello.'].forEach((letter,index)=>timers.push(setTimeout(()=>{word.textContent+=letter;},120+index*105)));
    content.forEach(node=>{node.inert=true;});document.documentElement.style.overflow='hidden';
    timers.push(setTimeout(()=>{
      opening.classList.add('is-dissolving'); enter();
      const start=performance.now();
      const dissolve=now=>{const p=Math.min(1,(now-start)/1500);paint(p);if(p<1)frame=requestAnimationFrame(dissolve);};
      frame=requestAnimationFrame(dissolve);
    },1100));
    timers.push(setTimeout(print,2050));
    timers.push(setTimeout(finish,2650));
  };
  const skip = () => {
    finish(); cancelAnimationFrame(printFrame);
    note.textContent=text; cover.classList.remove('is-arriving');
    cover.classList.add('skip-formation');
  };
  opening.querySelector('button').addEventListener('click',skip);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&running)skip();});
  replay.hidden=reduced.matches;printReplay.hidden=reduced.matches;
  replay.addEventListener('click',play);printReplay.addEventListener('click',print);
  reduced.addEventListener('change',()=>{finish();cancelAnimationFrame(printFrame);note.textContent=text;replay.hidden=reduced.matches;printReplay.hidden=reduced.matches;});
  window.addEventListener('pagehide',finish);
  if(!location.hash || location.hash==='#top')play();
})();

/* Sample the actual wordmark and follow the cube's first and last strokes. */
(() => {
  const hero=document.querySelector('.hero');
  const title=document.querySelector('#hero-title');
  const ink=title?.querySelector('.name-ink');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!ink || reduced.matches) return;
  const bar=document.querySelector('.topbar');
  function shade(){
    const t=Math.max(0, Math.min(1,(Number(hero.style.getPropertyValue('--hero-progress'))-.02)/.74));
    const v=Math.round(247-206*t);
    bar.style.setProperty('--bar-bg','rgb('+v+','+v+','+(v-2)+')');
    bar.style.setProperty('--bar-fg',v>117?'#090909':v>75?'#fff':'#e8e8e5');
  }
  shade();
  new MutationObserver(shade).observe(hero,{attributes:true,attributeFilter:['style']});
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx || !('letterSpacing' in ctx) || !('wordSpacing' in ctx)) return;
  canvas.setAttribute('aria-hidden','true');
  title.append(canvas);
  let points=[], last=-1;
  // Pre-render side-lit pearls for each depth band.
  const lights=Array.from({length:16},(_,i)=>{
    const s=document.createElement('canvas'); s.width=s.height=32;
    const g=s.getContext('2d'), shade=g.createRadialGradient(11,9,1,16,16,15);
    shade.addColorStop(0,'white');
    shade.addColorStop(.32,'#cdd3d6');
    shade.addColorStop(.78,'#343b45');
    shade.addColorStop(1,'#868a90');
    g.globalAlpha=.24+.76*i/15;
    g.fillStyle=shade; g.beginPath();g.arc(16,16,15,0,Math.PI*2);g.fill();
    return s;
  });
  function render(){
    const progress=Number(hero.style.getPropertyValue('--hero-progress'));
    const t=hero.classList.contains('skip-formation') ? 1 :
      Math.min(1,Math.max(0,(progress-.02)/.74));
    if(t===last || !points.length) return;
    last=t;
    const loose=1-t;
    ink.style.opacity=String(Math.max(0,(t-.72)/.28));
    canvas.style.opacity=String(Math.min(1,loose/.28));
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!loose) return;
    const f=loose*loose*(3-2*loose);
    const settle=Math.min(1,loose/.47);
    const silk=settle*settle*(3-2*settle);
    for(const [x,y,dx,dy,r,band,bx,by,phase] of points){
      const fold=f+.34*phase*f*(1-f);
      const bend=(1-fold)*silk;
      const d=r*(.65+.35*f);
      ctx.drawImage(lights[band],x+dx*fold+bx*bend-d/2,y+dy*fold+by*bend-d/2,d,d);
    }
  }
  function sample(){
    const css=getComputedStyle(title);
    const size=parseFloat(css.fontSize), pad=Math.ceil(size*.39);
    const w=title.clientWidth+pad*2,h=Math.ceil(parseFloat(css.lineHeight))+pad*2;
    canvas.width=w; canvas.height=h;
    canvas.style.left=canvas.style.top=-pad+'px';
    ctx.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
    ctx.letterSpacing=css.letterSpacing; ctx.wordSpacing=css.wordSpacing;
    const metrics=ctx.measureText(ink.textContent);
    ctx.fillText(ink.textContent,pad,(h+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2);
    const pixels=ctx.getImageData(0,0,w,h).data;
    ctx.clearRect(0,0,w,h);
    let seed=41;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    points=[]; last=-1;
    const step=Math.max(1,Math.round(size/88));
    for(let x=0;x<w;x+=step) for(let y=0;y<h;y+=step){
      if(pixels[(y*w+x)*4+3]>110) points.push([x,y]);
    }
    const rows=Math.max(10,Math.round(Math.sqrt(points.length/6)));
    // Keep the end column complete while retaining the full span of the letters.
    const columns=Math.floor(points.length/rows);
    const targets=points;
    points=Array.from({length:columns*rows},(_,i)=>targets[Math.floor(i*targets.length/(columns*rows))]);
    // Preserve the seeded bead sizes of the original ribbon.
    for(let i=1;i<points.length;i++) random();
    // Match contiguous patches of silk to contiguous areas of the strokes.
    function weave(part, left, top, width, height){
      if(part.length===1){points[left*rows+top]=part[0];return;}
      const axis=width>=height?0:1;
      part.sort((a,b)=>a[axis]-b[axis] || a[1-axis]-b[1-axis]);
      const n=Math.floor((axis?height:width)/2);
      const cut=n*(axis?width:height);
      weave(part.slice(0,cut),left,top,axis?width:n,axis?n:height);
      weave(part.slice(cut),left+(axis?0:n),top+(axis?n:0),axis?width:width-n,axis?height-n:height);
    }
    if(columns) weave(points.slice(),0,0,columns,rows);
    // Low-pass the destination surface along both fabric axes.
    let surface=points.map(p=>p.slice());
    for(const stride of [1,rows]){
      const length=stride===1?rows:columns;
      surface=surface.map((p,i,src)=>{
        const k=Math.floor(i/stride)%length;
        let x=0,y=0,total=0;
        for(let j=-5;j<=5;j++){
          const q=src[i+(Math.max(0,Math.min(length-1,k+j))-k)*stride];
          const weight=6-Math.abs(j);
          x+=q[0]*weight; y+=q[1]*weight; total+=weight;
        }
        return [x/total,y/total];
      });
    }
    points.forEach((p,i)=>{
      const u=Math.floor(i/rows)/Math.max(1,columns-1), v=(i%rows)/(rows-1)-.5;
      const a=10*u-1+v*1.75;
      const z=Math.cos(a)*v*1.7+.12*Math.sin(13*u);
      const perspective=1/(1-z*.15);
      const sx=w/2+(u-.5)*(w-2*pad)*(.5+.5*perspective);
      const sy=h/2+size*(-.1)+size*(.22*Math.sin(10*u+.45)+v*.78*Math.sin(a))*perspective;
      const band=Math.max(0,Math.min(15,Math.round(8+z*8)));
      p.push(sx-p[0],sy-p[1],Math.max(1.6,size*.021)*(.9+z*.45+random()*.18),band,surface[i][0]-p[0],surface[i][1]-p[1],Math.sin(7*u+v));
    });
    points.sort((a,b)=>a[5]-b[5]);
    const scale=Math.min(2,devicePixelRatio);
    canvas.style.width=w+'px'; canvas.style.height=h+'px';
    canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);
    render();
  }
  new ResizeObserver(sample).observe(title);
  new MutationObserver(render).observe(hero,{attributes:true,attributeFilter:['style','class']});
})();
