import{a as e,i as t,n,r,t as i}from"./index-COVDE8lV.js";var a={name:`maximize-2`,size:24,node:[[`path`,{d:`M15 3h6v6`,key:`1q9fwt`}],[`path`,{d:`m21 3-7 7`,key:`1l2asr`}],[`path`,{d:`m3 21 7-7`,key:`tjx5ai`}],[`path`,{d:`M9 21H3v-6`,key:`wtvkvv`}]]};a.node;var o=i(a),s={name:`minimize-2`,size:24,node:[[`path`,{d:`m14 10 7-7`,key:`oa77jy`}],[`path`,{d:`M20 10h-6V4`,key:`mjg0md`}],[`path`,{d:`m3 21 7-7`,key:`tjx5ai`}],[`path`,{d:`M4 14h6v6`,key:`rmj7iw`}]]};s.node;var c=i(s),l={name:`moon`,size:24,node:[[`path`,{d:`M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401`,key:`kfwtm`}]]};l.node;var u=i(l),d={name:`pause`,size:24,node:[[`rect`,{x:`14`,y:`3`,width:`5`,height:`18`,rx:`1`,key:`kaeet6`}],[`rect`,{x:`5`,y:`3`,width:`5`,height:`18`,rx:`1`,key:`1wsw3u`}]]};d.node;var f=i(d),p={name:`play`,size:24,node:[[`path`,{d:`M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z`,key:`10ikf1`}]]};p.node;var m=i(p),h={name:`sun`,size:24,node:[[`circle`,{cx:`12`,cy:`12`,r:`4`,key:`4exip2`}],[`path`,{d:`M12 2v2`,key:`tus03m`}],[`path`,{d:`M12 20v2`,key:`1lh1kg`}],[`path`,{d:`m4.93 4.93 1.41 1.41`,key:`149t6j`}],[`path`,{d:`m17.66 17.66 1.41 1.41`,key:`ptbguv`}],[`path`,{d:`M2 12h2`,key:`1t8f8n`}],[`path`,{d:`M20 12h2`,key:`1q8mjw`}],[`path`,{d:`m6.34 17.66-1.41 1.41`,key:`1m8zz5`}],[`path`,{d:`m19.07 4.93-1.41 1.41`,key:`1shlcs`}]]};h.node;var g=i(h),_=e(t(),1),v=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,y=`
precision highp float;

uniform vec2  uRes;
uniform float uZoom;     // 1..6.25, one seamless period
uniform float uRot;      // camera rotation around the focus
uniform vec2  uPan;      // parallax offset in device px
uniform float uDpr;
uniform float uTheme;    // 0 = night, 1 = day
uniform float uHue;      // 0..1 palette drift
uniform float uRipple;   // 0..1 brightness wave through the scales
uniform float uBreath;   // petal plumpness
uniform float uTwist;    // alternating petal twist per level
uniform float uFade;     // intro fade 0..1

const float OFFS   = 0.6;     // copies sit at (±OFFS, ±OFFS)
const float SCALE  = 0.4;     // and are SCALE times the size of their parent
const vec2  FOCUS  = vec2(-0.4285714286); // -OFFS / (1 + SCALE)
const float ANCEST = 244.140625; // 6.25^3: start three zoom periods above the view
const float HALF_H = 1.05;    // half of the view height in cell units
const float PETAL  = 1.08;    // petal length
const float MARGIN = 1.45;    // petal tips and glow reach slightly out of their cell
const float TAU    = 6.28318530718;

// Approximate distance to the rose r = A|cos2θ| / (1 + k sin²2θ).
float roseDist(vec2 p, float A, float k) {
  float r2 = max(dot(p, p), 1e-12);
  float r  = sqrt(r2);
  float c  = (p.x * p.x - p.y * p.y) / r2;
  float s  = 2.0 * p.x * p.y / r2;
  float D  = 1.0 + k * s * s;
  float g  = A * abs(c) / D;
  float gp = -2.0 * A * s * (D + 2.0 * k * c * c) / (D * D) * sign(c);
  float q  = gp / max(r, 1e-6);
  // the curve passes through the origin, so the distance never exceeds r
  return min(abs(r - g) / sqrt(1.0 + q * q), r);
}

vec3 palette(float t) {
  // ice cyan → azure → lavender, blended cyclically
  vec3 w = 0.5 + 0.5 * cos(TAU * (t - vec3(0.0, 0.3333, 0.6667)));
  w = w * w;
  vec3 ice      = vec3(0.56, 0.88, 1.00);
  vec3 azure    = vec3(0.30, 0.58, 1.00);
  vec3 lavender = vec3(0.66, 0.54, 1.00);
  return (ice * w.x + azure * w.y + lavender * w.z) / (w.x + w.y + w.z);
}

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 frag = gl_FragCoord.xy - 0.5 * uRes - uPan;
  float pxPerUnit = uRes.y / (2.0 * HALF_H) * uZoom;
  vec2 v = rot(uRot) * (frag / pxPerUnit);

  vec2 q = FOCUS + v / ANCEST;
  float P = pxPerUnit * ANCEST;          // device px per local unit
  float minPx = 12.0 * uDpr;              // smallest cell still drawn

  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  float carry = 1.0;                     // soft fade at cell borders

  for (int i = 0; i < 32; i++) {
    float node = 2.0 * P;                // cell size on screen, px
    if (node < minPx) break;

    float parity = mod(float(i), 2.0) * 2.0 - 1.0;
    vec2 pr = rot(uTwist * parity) * q;
    float d = roseDist(pr, PETAL, uBreath) * P;

    float lvl = log2(node / uRes.y);     // 0 → cell as tall as the screen
    float fade = smoothstep(minPx, minPx * 5.0, node);
    float giant = 1.0 - 0.55 * smoothstep(1.0, 4.0, lvl);

    float halfW = mix(0.45, 1.05, smoothstep(-5.0, 1.0, lvl)) * uDpr;
    float core = 1.0 - smoothstep(halfW - 0.6 * uDpr, halfW + 0.9 * uDpr, d);
    float glow = 0.32 * exp(-d / (2.0 * uDpr)) + 0.07 * exp(-d / (9.0 * uDpr));

    float wave = 0.72 + 0.28 * cos(TAU * (lvl * 0.35 - uRipple));
    float w = carry * fade * giant * wave * (core + glow);

    acc  += palette(lvl * 0.13 + uHue) * w;
    wsum += w;

    // descend into the quadrant copy that contains this pixel
    q = (q - OFFS * sign(q)) / SCALE;
    P *= SCALE;
    carry *= 1.0 - smoothstep(1.12, MARGIN, max(abs(q.x), abs(q.y)));
    if (carry <= 0.0) break;             // in a corridor: no deeper copies
  }

  vec3 col = acc / max(wsum, 1e-4);
  float cover = 1.0 - exp(-1.5 * wsum);

  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float rad = length(uv);

  vec3 night = mix(vec3(0.030, 0.050, 0.110), vec3(0.008, 0.012, 0.030), smoothstep(0.0, 0.95, rad));
  vec3 nightOut = night * (1.0 - 0.35 * cover) + col * cover * 1.12;
  nightOut *= 1.0 - 0.35 * smoothstep(0.45, 1.15, rad);

  vec3 day = mix(vec3(0.995, 0.998, 1.0), vec3(0.925, 0.950, 0.985), smoothstep(0.1, 1.1, rad));
  vec3 ink = mix(col, vec3(0.08, 0.38, 0.72), 0.45) * 0.92;
  vec3 dayOut = mix(day, ink, cover * 0.92);

  vec3 outc = mix(nightOut, dayOut, uTheme);
  vec3 bg = mix(night, day, uTheme);
  outc = mix(bg, outc, uFade);
  outc += (hash(gl_FragCoord.xy + uHue * 97.0) - 0.5) / 255.0; // dither
  gl_FragColor = vec4(outc, 1.0);
}
`,b=6.25,x=13;function S(e,t,n){let r=e.createShader(t);if(!r)throw Error(`shader`);if(e.shaderSource(r,n),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS)){let t=e.getShaderInfoLog(r);throw e.deleteShader(r),Error(t??`shader compile failed`)}return r}var C=class{gl;canvas;uniforms={};raf=0;last=0;disposed=!1;zoomPhase=0;clock=0;intro=0;themeMix=0;pan={x:0,y:0};panTarget={x:0,y:0};scale=1;frameAvg=16;framesSinceResize=0;options;constructor(e,t){let n=e.getContext(`webgl`,{antialias:!1,alpha:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!1});if(!n)throw Error(`WebGL is not available`);this.gl=n,this.canvas=e,this.options={...t},this.themeMix=+(t.theme===`day`);let r=n.createProgram();if(!r)throw Error(`program`);if(n.attachShader(r,S(n,n.VERTEX_SHADER,v)),n.attachShader(r,S(n,n.FRAGMENT_SHADER,y)),n.linkProgram(r),!n.getProgramParameter(r,n.LINK_STATUS))throw Error(n.getProgramInfoLog(r)??`link failed`);n.useProgram(r);let i=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,i),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let a=n.getAttribLocation(r,`aPos`);n.enableVertexAttribArray(a),n.vertexAttribPointer(a,2,n.FLOAT,!1,0,0);for(let e of[`uRes`,`uZoom`,`uRot`,`uPan`,`uDpr`,`uTheme`,`uHue`,`uRipple`,`uBreath`,`uTwist`,`uFade`])this.uniforms[e]=n.getUniformLocation(r,e)}start(){this.last=performance.now();let e=t=>{this.disposed||(this.frame(t),this.raf=requestAnimationFrame(e))};this.raf=requestAnimationFrame(e)}setPointer(e,t){let n=Math.min(window.innerWidth,window.innerHeight)*.035;this.panTarget.x=-e*n,this.panTarget.y=t*n}dispose(){this.disposed=!0,cancelAnimationFrame(this.raf),this.gl.getExtension(`WEBGL_lose_context`)?.loseContext()}resize(){let e=Math.min(window.devicePixelRatio||1,2)*this.scale,t=Math.max(1,Math.round(this.canvas.clientWidth*e)),n=Math.max(1,Math.round(this.canvas.clientHeight*e));return(this.canvas.width!==t||this.canvas.height!==n)&&(this.canvas.width=t,this.canvas.height=n,this.framesSinceResize=0),e}adapt(e){this.frameAvg+=(e-this.frameAvg)*.05,this.framesSinceResize++,this.framesSinceResize<45||(this.frameAvg>24&&this.scale>.5?(this.scale=Math.max(.5,this.scale*.85),this.framesSinceResize=0):this.frameAvg<13&&this.scale<1&&(this.scale=Math.min(1,this.scale*1.1),this.framesSinceResize=0))}frame(e){let t=this.gl,n=Math.min(100,e-this.last);this.last=e;let r=n/1e3;document.hidden||this.adapt(n);let{speed:i,paused:a,theme:o}=this.options,s=a?0:i;this.zoomPhase=(this.zoomPhase+r*s/x)%1,this.clock+=r*(a?0:Math.max(.35,i)),this.intro=Math.min(1,this.intro+r/1.6);let c=+(o===`day`);this.themeMix+=(c-this.themeMix)*Math.min(1,r*4);let l=Math.min(1,r*2.2);this.pan.x+=(this.panTarget.x-this.pan.x)*l,this.pan.y+=(this.panTarget.y-this.pan.y)*l;let u=this.resize();t.viewport(0,0,this.canvas.width,this.canvas.height);let d=this.clock,f=Math.PI*2,p=this.uniforms;t.uniform2f(p.uRes,this.canvas.width,this.canvas.height),t.uniform1f(p.uZoom,b**+this.zoomPhase),t.uniform1f(p.uRot,d*.035%f),t.uniform2f(p.uPan,this.pan.x*u,this.pan.y*u),t.uniform1f(p.uDpr,u),t.uniform1f(p.uTheme,this.themeMix),t.uniform1f(p.uHue,d/90%1),t.uniform1f(p.uRipple,d/7%1),t.uniform1f(p.uBreath,2.3+.75*Math.sin(d*f/9)),t.uniform1f(p.uTwist,.09*Math.sin(d*f/23));let m=this.intro;t.uniform1f(p.uFade,m*m*(3-2*m)),t.drawArrays(t.TRIANGLES,0,3)}},w=r(),T=[.25,.5,1,1.5,2.5],E=3200;function D(){let e=(0,_.useRef)(null),t=(0,_.useRef)(null),r=(0,_.useRef)(void 0),[i,a]=(0,_.useState)(!1),[s,l]=(0,_.useState)(!1),[d,p]=(0,_.useState)(`night`),[h,v]=(0,_.useState)(2),[y,b]=(0,_.useState)(!1),[x,S]=(0,_.useState)(!1),D=T[h];(0,_.useEffect)(()=>{let n=e.current;if(!n)return;let r=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;r&&v(0);let i;try{i=new C(n,{speed:r?T[0]:T[2],paused:!1,theme:`night`})}catch{a(!0);return}t.current=i,i.start();let o=e=>{e.preventDefault(),a(!0)};return n.addEventListener(`webglcontextlost`,o),()=>{n.removeEventListener(`webglcontextlost`,o),i.dispose(),t.current=null}},[]),(0,_.useEffect)(()=>{let e=t.current;e&&(e.options={speed:D,paused:s,theme:d})},[D,s,d]);let k=(0,_.useCallback)(()=>{b(!1),window.clearTimeout(r.current),r.current=window.setTimeout(()=>b(!0),E)},[]);(0,_.useEffect)(()=>{k();let e=e=>{k(),t.current?.setPointer(e.clientX/window.innerWidth*2-1,e.clientY/window.innerHeight*2-1)},n=()=>t.current?.setPointer(0,0),i=()=>S(!!document.fullscreenElement);return window.addEventListener(`pointermove`,e),window.addEventListener(`pointerdown`,k),document.documentElement.addEventListener(`pointerleave`,n),document.addEventListener(`fullscreenchange`,i),()=>{window.clearTimeout(r.current),window.removeEventListener(`pointermove`,e),window.removeEventListener(`pointerdown`,k),document.documentElement.removeEventListener(`pointerleave`,n),document.removeEventListener(`fullscreenchange`,i)}},[k]);let A=(0,_.useCallback)(()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()},[]);(0,_.useEffect)(()=>{let e=e=>{if(!(e.target instanceof HTMLInputElement)){if(e.code===`Space`)e.preventDefault(),l(e=>!e);else if(e.key===`f`||e.key===`а`)A();else if(e.key===`t`||e.key===`е`)p(e=>e===`night`?`day`:`night`);else if(e.key===`ArrowUp`||e.key===`+`||e.key===`=`)v(e=>Math.min(T.length-1,e+1));else if(e.key===`ArrowDown`||e.key===`-`)v(e=>Math.max(0,e-1));else return;k()}};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[A,k]);let j=d===`day`;return(0,w.jsxs)(`main`,{className:n(`fixed inset-0 overflow-hidden select-none transition-colors duration-700`,j?`bg-[#f6f9ff] text-[#16345c]`:`bg-[#050915] text-[#dbe9ff]`,y&&`cursor-none`),children:[i?(0,w.jsx)(`img`,{src:`fractal-original.gif`,alt:`Фрактал жизни`,className:`absolute inset-0 h-full w-full object-cover`}):(0,w.jsx)(`canvas`,{ref:e,className:`absolute inset-0 block h-full w-full`,"aria-label":`Анимация: бесконечное погружение во фрактал жизни`,role:`img`,onDoubleClick:A}),(0,w.jsxs)(`header`,{className:n(`pointer-events-none absolute left-6 top-6 transition-opacity duration-1000 sm:left-10 sm:top-9`,y?`opacity-0`:`opacity-100`),children:[(0,w.jsx)(`h1`,{className:`fractal-title text-4xl leading-none sm:text-6xl`,children:`Фрактал жизни`}),(0,w.jsx)(`p`,{className:`fractal-ui mt-3 text-[11px] uppercase tracking-[0.32em] opacity-60 sm:text-xs`,children:`бесконечное погружение`})]}),(0,w.jsx)(`div`,{className:n(`absolute inset-x-0 bottom-6 flex justify-center px-4 transition-all duration-700 sm:bottom-9`,y?`pointer-events-none translate-y-3 opacity-0`:`translate-y-0 opacity-100`),children:(0,w.jsxs)(`div`,{className:n(`fractal-ui flex items-center gap-1 rounded-full border px-2 py-1.5 shadow-2xl backdrop-blur-xl`,j?`border-[#16345c]/10 bg-white/60 shadow-[#2a5ea8]/10`:`border-white/10 bg-[#0b1430]/55 shadow-black/40`),children:[(0,w.jsx)(O,{label:s?`Продолжить (пробел)`:`Пауза (пробел)`,onClick:()=>l(e=>!e),day:j,children:s?(0,w.jsx)(m,{className:`size-4`}):(0,w.jsx)(f,{className:`size-4`})}),(0,w.jsx)(`div`,{className:`mx-1 flex items-center gap-0.5`,role:`group`,"aria-label":`Скорость`,children:T.map((e,t)=>(0,w.jsxs)(`button`,{type:`button`,onClick:()=>v(t),"aria-pressed":t===h,className:n(`h-8 min-w-10 rounded-full px-2 text-xs tabular-nums transition-colors`,t===h?j?`bg-[#16345c] text-white`:`bg-[#cfe3ff] text-[#071027]`:j?`opacity-60 hover:bg-[#16345c]/10 hover:opacity-100`:`opacity-60 hover:bg-white/10 hover:opacity-100`),children:[e,`×`]},e))}),(0,w.jsx)(O,{label:j?`Ночная тема (T)`:`Дневная тема (T)`,onClick:()=>p(j?`night`:`day`),day:j,children:j?(0,w.jsx)(u,{className:`size-4`}):(0,w.jsx)(g,{className:`size-4`})}),(0,w.jsx)(O,{label:x?`Выйти из полноэкранного режима (F)`:`Во весь экран (F)`,onClick:A,day:j,children:x?(0,w.jsx)(c,{className:`size-4`}):(0,w.jsx)(o,{className:`size-4`})})]})})]})}function O({label:e,onClick:t,day:r,children:i}){return(0,w.jsx)(`button`,{type:`button`,onClick:t,"aria-label":e,title:e,className:n(`grid size-9 place-items-center rounded-full transition-colors`,r?`hover:bg-[#16345c]/10`:`hover:bg-white/10`),children:i})}function k(){return(0,w.jsx)(D,{})}export{k as component};