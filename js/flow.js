/* Paper Shaders, Apache-2.0, github.com/paper-design/shaders */
(()=>{var oe=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  // fit = none
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) { // fit = contain
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) { // fit = cover
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);


  // ===================================================

  float fixedRatio = 1.;
  vec2 fixedRatioBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  v_objectBoxSize = getBoxSize(fixedRatio, fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  // ===================================================

  v_responsiveBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;

  #ifdef ADD_HELPERS
  v_responsiveHelperBox = uv;
  v_responsiveHelperBox *= responsiveBoxScale;
  v_responsiveHelperBox += boxOrigin * (responsiveBoxScale - 1.);
  #endif

  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  // ===================================================

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 patternBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;

  vec3 boxSizeData = getBoxSize(patternBoxRatio, patternBoxGivenSize);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;

  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  // x100 is a default multiplier between vertex and fragmant shaders
  // we use it to avoid UV presision issues
  v_patternUV *= .01;

  // ===================================================

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`;var se=1920*1080*4,w=class{parentElement;canvasElement;gl;program=null;uniformLocations={};fragmentShader;rafId=null;lastRenderTime=0;currentFrame=0;speed=0;currentSpeed=0;providedUniforms;mipmaps=[];hasBeenDisposed=!1;resolutionChanged=!0;textures=new Map;minPixelRatio;maxPixelCount;isSafari=we();uniformCache={};textureUnitMap=new Map;ownerDocument;constructor(e,t,i,n,l=0,s=0,a=2,c=se,v=[]){if(e?.nodeType===1)this.parentElement=e;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(this.ownerDocument=e.ownerDocument,!this.ownerDocument.querySelector("style[data-paper-shader]")){let E=this.ownerDocument.createElement("style");E.innerHTML=ye,E.setAttribute("data-paper-shader",""),this.ownerDocument.head.prepend(E)}let p=this.ownerDocument.createElement("canvas");this.canvasElement=p,this.parentElement.prepend(p),this.fragmentShader=t,this.providedUniforms=i,this.mipmaps=v,this.currentFrame=s,this.minPixelRatio=a,this.maxPixelCount=c;let b=p.getContext("webgl2",{antialias:!1,depth:!1,stencil:!1,...n});if(!b)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=b,this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setupIntersectionObserver(),this.setSpeed(l),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,this.ownerDocument.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}initProgram=()=>{let e=Re(this.gl,oe,this.fragmentShader);e&&(this.program=e,this.gl.useProgram(e))};setupPositionAttribute=()=>{let e=this.gl.getAttribLocation(this.program,"a_position"),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t);let i=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(i),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)};setupUniforms=()=>{let e={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([t,i])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),i instanceof HTMLImageElement){let n=`${t}AspectRatio`;e[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=e};renderScale=1;parentWidth=0;parentHeight=0;parentDevicePixelWidth=0;parentDevicePixelHeight=0;devicePixelsSupported=!1;intersectionObserver=null;isInViewport=!0;resizeObserver=null;setupResizeObserver=()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){let t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.canvasElement)};setupIntersectionObserver=()=>{let e=this.ownerDocument.defaultView;e?.IntersectionObserver&&(this.intersectionObserver=new e.IntersectionObserver(([t])=>{this.isInViewport=t?.isIntersecting??!0,this.updateCurrentSpeed()}),this.intersectionObserver.observe(this.parentElement))};handleVisualViewportChange=()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()};handleResize=()=>{let e=0,t=0,i=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){let p=Math.max(1,this.minPixelRatio/i);e=this.parentDevicePixelWidth*p*n,t=this.parentDevicePixelHeight*p*n}else{let p=Math.max(i,this.minPixelRatio)*n;if(this.isSafari){let b=Ee(this.ownerDocument);p*=Math.max(1,b)}e=Math.round(this.parentWidth)*p,t=Math.round(this.parentHeight)*p}let l=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),s=Math.min(1,l),a=Math.round(e*s),c=Math.round(t*s),v=a/Math.round(this.parentWidth);(this.canvasElement.width!==a||this.canvasElement.height!==c||this.renderScale!==v)&&(this.renderScale=v,this.canvasElement.width=a,this.canvasElement.height=c,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))};render=e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}let t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null};requestRender=()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)};setTextureUniform=(e,t)=>{if(!t.complete||t.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);let{texture:i,textureUnit:n}=this.createTexture(e);this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));let l=this.gl.getError();if(l!==this.gl.NO_ERROR||i===null){console.error("Paper Shaders: WebGL error when uploading texture:",l);return}this.textures.set(e,i);let s=this.uniformLocations[e];if(s){this.gl.uniform1i(s,n);let a=`${e}AspectRatio`,c=this.uniformLocations[a];if(c){let v=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(c,v)}}};createTexture=e=>{let t=this.textures.get(e);t&&this.gl.deleteTexture(t),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);let i=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+i);let n=this.gl.createTexture();return this.gl.bindTexture(this.gl.TEXTURE_2D,n),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),{texture:n,textureUnit:i}};areUniformValuesEqual=(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((i,n)=>this.areUniformValuesEqual(i,t[n])):!1;setUniformValues=e=>{Object.entries(e).forEach(([t,i])=>{let n=i;if(i instanceof HTMLImageElement&&(n=`${i.src.slice(0,200)}|${i.naturalWidth}x${i.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[t],n))return;this.uniformCache[t]=n;let l=this.uniformLocations[t];if(!l){console.warn(`Uniform location for ${t} not found`);return}if(i instanceof HTMLImageElement)this.setTextureUniform(t,i);else if(Array.isArray(i)){let s=null,a=null;if(i[0]!==void 0&&Array.isArray(i[0])){let c=i[0].length;if(i.every(v=>v.length===c))s=i.flat(),a=c;else{console.warn(`All child arrays must be the same length for ${t}`);return}}else s=i,a=s.length;switch(a){case 2:this.gl.uniform2fv(l,s);break;case 3:this.gl.uniform3fv(l,s);break;case 4:this.gl.uniform4fv(l,s);break;case 9:this.gl.uniformMatrix3fv(l,!1,s);break;case 16:this.gl.uniformMatrix4fv(l,!1,s);break;default:console.warn(`Unsupported uniform array length: ${a}`)}}else typeof i=="number"?this.gl.uniform1f(l,i):typeof i=="boolean"?this.gl.uniform1i(l,i?1:0):console.warn(`Unsupported uniform type for ${t}: ${typeof i}`)})};getCurrentFrame=()=>this.currentFrame;setFrame=e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.renderUnlessAnimating()};setSpeed=(e=1)=>{this.speed=e,this.updateCurrentSpeed()};updateCurrentSpeed=()=>{this.setCurrentSpeed(this.ownerDocument.hidden||!this.isInViewport?0:this.speed)};setCurrentSpeed=e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)};setMaxPixelCount=(e=se)=>{this.maxPixelCount=e,this.handleResize()};setMinPixelRatio=(e=2)=>{this.minPixelRatio=e,this.handleResize()};setUniforms=e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.renderUnlessAnimating()};renderUnlessAnimating=()=>{this.rafId===null&&this.render(performance.now())};handleDocumentVisibilityChange=()=>{this.updateCurrentSpeed()};dispose=()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.gl.getExtension("WEBGL_lose_context")?.loseContext(),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),this.intersectionObserver&&(this.intersectionObserver.disconnect(),this.intersectionObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),this.ownerDocument.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount}};function ne(r,e,t){let i=r.createShader(e);return i?(r.shaderSource(i,t),r.compileShader(i),r.getShaderParameter(i,r.COMPILE_STATUS)?i:(console.error("An error occurred compiling the shaders: "+r.getShaderInfoLog(i)),r.deleteShader(i),null)):null}function Re(r,e,t){let i=r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.MEDIUM_FLOAT),n=i?i.precision:null;n&&n<23&&(e=e.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),t=t.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));let l=ne(r,r.VERTEX_SHADER,e),s=ne(r,r.FRAGMENT_SHADER,t);if(!l||!s)return null;let a=r.createProgram();return a?(r.attachShader(a,l),r.attachShader(a,s),r.linkProgram(a),r.getProgramParameter(a,r.LINK_STATUS)?(r.detachShader(a,l),r.detachShader(a,s),r.deleteShader(l),r.deleteShader(s),a):(console.error("Unable to initialize the shader program: "+r.getProgramInfoLog(a)),r.deleteProgram(a),r.deleteShader(l),r.deleteShader(s),null)):null}var ye=`@layer paper-shaders {
  :where([data-paper-shader]) {
    isolation: isolate;
    position: relative;

    & > canvas {
      contain: strict;
      display: block;
      position: absolute;
      inset: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      corner-shape: inherit;
    }
  }
}`;function we(){let r=navigator.userAgent.toLowerCase();return r.includes("safari")&&!r.includes("chrome")&&!r.includes("android")}function Ee(r){let e=visualViewport?.scale??1,t=visualViewport?.width??window.innerWidth,i=window.innerWidth-r.documentElement.clientWidth,n=e*t+i,l=outerWidth/n,s=Math.round(100*l);return s%5===0?s/100:s===33?1/3:s===67?2/3:s===133?4/3:l}var ae=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,le=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`;var ce=`
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
    -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
    + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
      dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`;var Ue={red:{lo:.16,hi:.515,vein:[.8,.125,84],c:[[.2,.05,232],[.27,.062,212],[.34,.074,196],[.42,.086,182],[.5,.098,168]]},sky:{lo:.79,hi:.96,vein:[.66,.115,72],c:[[.8,.085,188],[.85,.072,175],[.89,.058,158],[.92,.062,118],[.94,.05,96]]},pale:{lo:.91,hi:.985,vein:[.8,.09,82],c:[[.91,.038,188],[.94,.026,172],[.96,.018,150],[.965,.024,100],[.98,.01,95]]},white:{lo:.94,hi:.995,vein:[.86,.07,84],c:[[.95,.02,185],[.97,.012,165],[.985,.006,140],[.98,.014,95],[.995,.003,95]]},deep:{lo:.12,hi:.38,vein:[.74,.12,80],c:[[.15,.04,262],[.19,.046,242],[.24,.055,220],[.3,.066,200],[.36,.078,184]]},gold:{lo:.72,hi:.94,vein:[.36,.07,200],c:[[.74,.125,70],[.79,.13,80],[.85,.11,88],[.9,.08,92],[.82,.07,150]]}},X=`#version 300 es
precision highp float;
uniform float u_time, u_scroll, u_rate;
uniform mediump float u_pixelRatio;
uniform mediump vec2 u_resolution;
uniform vec3 u_lab[20];
uniform vec3 u_vein[4];
uniform vec3 u_edge, u_amp, u_seed;
uniform vec4 u_lo, u_hi, u_free, u_shut;
out vec4 outColor;
${ce}
${le}
${ae}
vec3 toRGB(vec3 c){
  float l=c.x+.3963377774*c.y+.2158037573*c.z, m=c.x-.1055613458*c.y-.0638541728*c.z, s=c.x-.0894841775*c.y-1.2914855480*c.z;
  l=l*l*l; m=m*m*m; s=s*s*s;
  vec3 r=vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s);
  r=clamp(r,0.,1.); return mix(12.92*r,1.055*pow(r,vec3(1./2.4))-.055,step(.0031308,r));
}
/* five colours laid along 0..1 */
vec3 ramp(vec3 c[5],float t){ t=clamp(t,0.,1.)*4.; vec3 o=c[0];
  for(int i=1;i<5;i++) o=mix(o,c[i],smoothstep(0.,1.,t-float(i-1))); return o; }
/* the outline between two sections, different at every border */
float wave(float w,float s,float t){ float x=w*1.4+s*1.9; x+=.4*sin(x*2.7+t*.07); return sin(x*4.2+1.6*sin(x*2.3+t*.06))*.62+.38*sin(x*9.+2.*sin(x*3.1)); }
float four(vec4 v,vec3 k){ return mix(mix(mix(v.x,v.y,k.x),v.z,k.y),v.w,k.z); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,u_resolution.y-gl_FragCoord.y)/u_pixelRatio;
  float W=u_resolution.x/u_pixelRatio, unit=mix(560.,900.,smoothstep(390.,1300.,W));
  vec2 p=vec2(px.x,px.y+u_scroll*u_rate)/unit; float t=u_time;
  /* marble: bend the page five times, then cut it into bands. Gold runs along some of the cuts */
  vec2 q=p*1.25; float tt=t*.045;
  for(int i=1;i<6;i++){ float f=float(i); q.x+=.62/f*sin(f*1.35*q.y+tt+f*1.7); q.y+=.58/f*cos(f*1.55*q.x-tt*.8+f*.9); }
  float s=q.x*1.05+q.y*.75+.18*snoise(q*1.1);
  float band=s*1.9, fb=fract(band), id=floor(band);
  float r0=hash11(id+3.), r1=hash11(id+4.), fw=fwidth(band);
  float idx=mix(r0,r1,smoothstep(1.-max(.10,fw*1.2),1.,fb))+.16*sin(s*21.);
  float d=min(fb,1.-fb)/max(fw,1e-4), vein=0.;
  if(d<4.2){ float gate=smoothstep(-.35,.55,snoise(p*.8+9.));   /* 4.2: the widest a vein gets. Most of the page skips this */
    if(gate>0.){ float n=.5+.5*snoise(q*.9+4.), thick=.6+2.4*n*n; vein=(1.-smoothstep(thick,thick+1.2,d))*gate; } }
  float relief=.03*sin(s*21.+.6);
  /* which section's colours */
  float w=px.x/unit; vec3 y=vec3(px.y)-u_edge, k=step(0.,y);
  if(abs(y.x)<u_amp.x+2.) k.x=smoothstep(-1.1,1.1,y.x-u_amp.x*wave(w,u_seed.x,t));
  if(abs(y.y)<u_amp.y+2.) k.y=smoothstep(-1.1,1.1,y.y-u_amp.y*wave(w,u_seed.y,t));
  if(abs(y.z)<u_amp.z+2.) k.z=smoothstep(-1.1,1.1,y.z-u_amp.z*wave(w,u_seed.z,t));
  vec3 c[5]; for(int i=0;i<5;i++) c[i]=mix(mix(mix(u_lab[i],u_lab[i+5],k.x),u_lab[i+10],k.y),u_lab[i+15],k.z);
  vec3 vn=mix(mix(mix(u_vein[0],u_vein[1],k.x),u_vein[2],k.y),u_vein[3],k.z);
  float lo=four(u_lo,k), hi=four(u_hi,k), fy=four(u_free,k), sy=four(u_shut,k);
  /* free: only pictures here, so the paint may be brighter and the gold stronger */
  float loose=smoothstep(fy,fy+160.,px.y)*(1.-smoothstep(sy-70.,sy-14.,px.y));
  vec3 col=ramp(c,idx);
  col.x+=relief*mix(clamp((hi-lo)*4.6,.4,1.),1.35,loose);
  col=mix(col,vn,vein*mix(.55,.95,loose));
  /* words stay readable: lightness is held inside the section's range */
  col.x=clamp(col.x,lo-loose*.12,hi+loose*.24);
  vec3 rgb=toRGB(col)+(hash21(gl_FragCoord.xy*.71+3.)-.5)*.014;
  outColor=vec4(rgb,1.);
}`,$=.72,he=Math.PI/180,ue=([r,e,t])=>[r,e*Math.cos(t*he),e*Math.sin(t*he)],S=1e5,me=[S,S,S,S],j=(r,e,t=[S,S,S],i=[0,0,0],n=[0,1.7,3.4],l=me,s=me)=>{let a=r.map(c=>Ue[c]);return{u_scroll:e,u_rate:$,u_lab:a.flatMap(c=>c.c.map(ue)),u_vein:a.map(c=>ue(c.vein)),u_edge:t,u_amp:i,u_seed:n,u_free:l,u_shut:s,u_lo:a.map(c=>c.lo),u_hi:a.map(c=>c.hi)}},ze=(r,e,t,i)=>{let n=new w(r,X,j([e,e,e,e],t),{preserveDrawingBuffer:!0},0,i,1,4e6);return n.setFrame(i),n},fe=0,_=0,Be=0,A=innerWidth>700?[14e5,8e5,45e4]:[7e5,4e5,22e4],Y=()=>{let r=document.documentElement,e=document.querySelector(".nav"),t=[...document.querySelectorAll("main [data-tone], .foot")];if(!e||!t.length)return;let i=matchMedia("(prefers-reduced-motion:reduce)").matches;i&&($=1);let n=o=>{let m=document.createElement("div");return m.className=o,m.setAttribute("aria-hidden","true"),m},l=n("paint"),s=l.appendChild(document.createElement("div")),a=n("paint-nav");document.body.prepend(l),e.prepend(a);let c,v,p=[],b=!1,E=[],I=()=>{b=!0,c?.dispose(),v?.dispose(),r.classList.remove("is-marble"),l.remove(),a.remove(),E.forEach(o=>o())},pe=()=>{b||(I(),++fe<6&&setTimeout(Y,1200))},de=(o,m)=>{let x=1e4,g=1e4,d=document.createTreeWalker(o,4),y=document.createRange();for(;d.nextNode();){let u=d.currentNode,h=u.parentElement;if(!u.data.trim()||m?.contains(h)||!h.checkVisibility()||h.closest("svg,.sr"))continue;let f=h;for(;f!==o&&getComputedStyle(f).position!=="sticky";)f=f.parentElement;y.selectNodeContents(u);let z=y.getBoundingClientRect(),F=f.getBoundingClientRect();z.width&&(x=Math.min(x,z.top-F.top),g=Math.min(g,(m?m.getBoundingClientRect().top:F.bottom)-z.bottom))}return[Math.max(0,x),Math.max(0,g)]},G=()=>{let o=scrollY,m=h=>h.parentElement.closest("main [data-tone]"),x=t.filter(m),g=h=>h.offsetWidth>=r.clientWidth-2,d=t.filter(h=>!m(h)||g(h));t.forEach(h=>h.classList.toggle("see-through",d.includes(h)));let y=d.map((h,f)=>d[f+1]&&h.contains(d[f+1])?d[f+1]:null),u=d.map((h,f)=>de(h,y[f]));p=d.map((h,f)=>{let z=Math.min(120,u[f][1]),F=Math.min(120,u[f+1]?u[f+1][0]:0),_e=h.querySelector(".rail"),Se=h.querySelector(".rail__note"),te=P=>P?P.getBoundingClientRect().top+o:1e6,ie=y[f],re=x.some(P=>!g(P)&&h.contains(P)),be=ie?ie.getBoundingClientRect().top:h.getBoundingClientRect().bottom;return{e:h,end:be+o+(re?0:(F-z)/2),amp:re?0:Math.max(3,(z+F)/2-14)/1.25,free:te(_e)+40,shut:te(Se),bg:getComputedStyle(h).getPropertyValue("--bg")}}),l.style.background=`linear-gradient(${p.map((h,f)=>`${h.bg} ${f?p[f-1].end:0}px ${h.end}px`)})`},Z=()=>Math.round((s.offsetHeight-innerHeight)/2),ve=()=>{let o=scrollY-Z();return s.style.transform=`translate3d(0,${o}px,0)`,o},W=()=>{let o=ve(),m=p.length-1,x=p.findIndex(u=>u.end-o>-140);x<0&&(x=m);let g=[0,1,2],d=[0,1,2,3].map(u=>p[Math.min(x+u,m)]),y=innerWidth>700?62:34;return j(d.map(u=>u.e.dataset.tone),o,g.map(u=>x+u<m?d[u].end-o:S),g.map(u=>Math.min(y,d[u].amp)),g.map(u=>(x+u)*2.37),d.map(u=>u.free-o),d.map(u=>u.shut-o))},B=e.dataset.tone,M=B,k=-1e4,K=o=>{e.dataset.tone!==M&&(B=M,M=e.dataset.tone,k=o);let m=i?1:Math.min(1,(o-k)/120);return j([M,B,B,B],(i?0:scrollY)+Z()*(1/$-1),[-90+260*m,S,S],[26,0,0])};try{G(),c=new w(s,X,W(),{powerPreference:"low-power",failIfMajorPerformanceCaveat:!0},0,9e3,1,A[_]),v=new w(a,X,K(0),{failIfMajorPerformanceCaveat:!0},0,9e3,1,4e5)}catch{return I()}[c,v].forEach(o=>o.canvasElement.addEventListener("webglcontextlost",pe)),r.classList.add("is-marble");let xe=setTimeout(()=>{fe=0},3e4),H=-1,N=0,V=9e3,q=0,R=16,U=0,T=0,L=1e12,C=0,ge=0,O=0,D=()=>{O=O||setTimeout(()=>{O=0,G(),H=-1},60)},J=new ResizeObserver(()=>{b||(G(),c.setUniformValues(W()),c.setFrame(V))});J.observe(document.body),addEventListener("resize",D),addEventListener("load",D),E.push(()=>{J.disconnect(),removeEventListener("resize",D),removeEventListener("load",D),clearTimeout(O),clearTimeout(xe)});let Q=()=>{_=1,Be++<2&&setTimeout(Y,25e3),I()},ee=o=>{if(b)return;if(requestAnimationFrame(ee),o-q<1e3&&(R+=(Math.min(200,o-q)-R)*.06),q=o,U||(U=C=o+2500),R<=24?L=o:C=o,o>U)if(T&&R>T*.85){if(_=Math.max(0,_-1),c.setMaxPixelCount(A[_]),T=0,U=o+3e4,R>75)return Q()}else if(o-L>1200&&_<A.length-1)T=R,c.setMaxPixelCount(A[++_]),U=L=o+1500;else{if(o-L>1200&&R>75)return Q();T=0,_&&o-C>2e4&&ge++<3&&(c.setMaxPixelCount(A[--_]),U=C=o+1500)}let m=i||r.classList.contains("halted");!(scrollY!==H||o-k<400||e.dataset.tone!==M)&&(m||o-N<(_?30:14))||(m||(V+=Math.min(100,o-N)),N=o,H=scrollY,c.setUniformValues(W()),c.setFrame(V),v.setUniformValues(K(o)),v.setFrame(V))};requestAnimationFrame(ee)};document.body.dataset.sheet!=null?window.sheet=ze:Y();})();
