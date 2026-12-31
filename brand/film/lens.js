/**
 * The lens. Every frame of the film is many moments added together in linear light, which is what a real
 * shutter does, so fast moves blur properly. Then a little glow, a vignette, and grain fine enough to keep
 * dark skies from banding.
 */
const SCREEN = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
uint hash(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.y^v.z;}
float rnd(ivec2 p,int s){return float(hash(uvec3(uvec2(p),uint(s)))>>8)/16777216.;}
float tri(ivec2 p,int s){return rnd(p,s)+rnd(p,s+7919)-1.;}
`;
const SHADERS = {
  add: `uniform sampler2D a;uniform float weight;out vec4 o;void main(){ivec2 s=textureSize(a,0);ivec2 p=ivec2(gl_FragCoord.xy);
    o=vec4(lin(texelFetch(a,ivec2(p.x,s.y-1-p.y),0).rgb)*weight,1.);}`,
  down: `uniform sampler2D a;uniform vec2 size;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/size,h=.5/size;
    o=(texture(a,u)*4.+texture(a,u-h)+texture(a,u+h)+texture(a,u+vec2(h.x,-h.y))+texture(a,u-vec2(h.x,-h.y)))/8.;}`,
  up: `uniform sampler2D a,b;uniform vec2 size;uniform float wide;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/size,h=1./size;
    vec4 s=texture(a,u+vec2(-h.x*2.,0))+texture(a,u+vec2(h.x*2.,0))+texture(a,u+vec2(0,h.y*2.))+texture(a,u+vec2(0,-h.y*2.));
    s+=(texture(a,u+vec2(-h.x,h.y))+texture(a,u+h)+texture(a,u+vec2(h.x,-h.y))+texture(a,u-h))*2.;
    o=mix(texture(b,u),s/12.,wide);}`,
  grade: `uniform sampler2D a,b;uniform vec2 size;uniform float glow,vignette;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/size;
    vec3 c=mix(texture(a,u).rgb,texture(b,u).rgb,glow);vec2 q=(u-.5)*vec2(size.x/size.y,1.)/max(1.,size.x/size.y)*2.;
    o=vec4(enc(c*(1.-vignette*smoothstep(.35,1.5,length(q)))),1.);}`,
  show: `uniform sampler2D a;uniform int seed;uniform float grain;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);
    o=vec4(texelFetch(a,p,0).rgb+tri(p,seed)*(grain+.5)/255.,1.);}`,
  // Packs the frame as Y, U and V planes (BT.709), so the video gets these exact colours.
  yuv: `uniform sampler2D a;uniform ivec2 frame;uniform int seed;uniform float grain;out vec4 o;
    vec3 at(vec2 p){return texture(a,vec2(p.x,float(frame.y)-p.y)/vec2(frame)).rgb;}
    float byte(int x,int y){
      if(y<frame.y){vec3 c=at(vec2(x,y)+.5);float n=tri(ivec2(x,y),seed);return 16.+219.*dot(c,vec3(.2126,.7152,.0722))+n*(grain+.5);}
      int row=y-frame.y,part=row/(frame.y/4);row-=part*(frame.y/4);
      ivec2 c=ivec2(x%(frame.x/2),row*2+(x>=frame.x/2?1:0));
      vec2 p=vec2(c)*2.+vec2(0.,1.);vec3 k=(at(p)+at(p+vec2(1.,0.)))*.5;float l=dot(k,vec3(.2126,.7152,.0722));
      return 128.+224.*(part==0?(k.b-l)/1.8556:(k.r-l)/1.5748)+tri(c+ivec2(part*4096,9000),seed)*.5;}
    void main(){ivec2 p=ivec2(gl_FragCoord.xy);int x=p.x*4;o=floor(vec4(byte(x,p.y),byte(x+1,p.y),byte(x+2,p.y),byte(x+3,p.y))+.5)/255.;}`,
};
const LEVELS = 6;

export class Lens {
  constructor(canvas, W, H) {
    canvas.width = W;
    canvas.height = H;
    const gl = (this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }));
    gl.getExtension("EXT_color_buffer_float");
    this.W = W;
    this.H = H;
    this.programs = Object.fromEntries(Object.entries(SHADERS).map(([name, body]) => [name, this.program(HEAD + body)]));
    this.source = this.texture(gl.NEAREST);
    this.light = this.target(W, H);
    this.graded = this.target(W, H);
    this.steps = Array.from({ length: LEVELS }, (_, i) => this.target(W >> (i + 1), H >> (i + 1)));
    this.spread = this.steps.map((s) => this.target(s.w, s.h));
    this.packed = this.target(W / 4, (H * 3) / 2, gl.RGBA8, gl.UNSIGNED_BYTE);
    gl.bindVertexArray(gl.createVertexArray());
  }
  program(fragment) {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, SCREEN], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  }
  texture(filter) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [["MIN_FILTER", filter], ["MAG_FILTER", filter], ["WRAP_S", gl.CLAMP_TO_EDGE], ["WRAP_T", gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], v);
    return t;
  }
  target(w, h, format = this.gl.RGBA16F, type = this.gl.HALF_FLOAT) {
    const { gl } = this;
    const tex = this.texture(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, gl.RGBA, type, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  pass(name, to, textures, values = {}) {
    const { gl } = this;
    const p = this.programs[name];
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
    gl.viewport(0, 0, to ? to.w : this.W, to ? to.h : this.H);
    textures.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(gl.getUniformLocation(p, "ab"[i]), i);
    });
    for (const [k, v] of Object.entries(values)) {
      const at = gl.getUniformLocation(p, k);
      if (k === "seed") gl.uniform1i(at, v);
      else if (k === "frame") gl.uniform2i(at, ...v);
      else if (Array.isArray(v)) gl.uniform2f(at, ...v);
      else gl.uniform1f(at, v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Opens the shutter. */
  open() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.light.fbo);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  /** Lets one moment in. */
  expose(canvas, weight) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.source);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.pass("add", this.light, [this.source], { weight });
    gl.disable(gl.BLEND);
  }
  /** Closes it, and finishes the picture. */
  close({ glow = 0.1, vignette = 0 } = {}) {
    const { steps, spread } = this;
    steps.forEach((s, i) => this.pass("down", s, [i ? steps[i - 1].tex : this.light.tex], { size: [s.w, s.h] }));
    for (let i = LEVELS - 2; i >= 0; i--) {
      const from = i === LEVELS - 2 ? steps[LEVELS - 1] : spread[i + 1];
      this.pass("up", spread[i], [from.tex, steps[i].tex], { size: [spread[i].w, spread[i].h], wide: 0.62 });
    }
    this.pass("grade", this.graded, [this.light.tex, spread[0].tex], { size: [this.W, this.H], glow, vignette });
  }
  /** Puts the picture on the page. */
  show(seed = 1, grain = 0.6) {
    this.pass("show", null, [this.graded.tex], { seed, grain });
  }
  /** Writes the picture into `out` as one frame of yuv420p video. */
  read(out, seed = 1, grain = 0.6) {
    const { gl, packed } = this;
    this.pass("yuv", packed, [this.graded.tex], { frame: [this.W, this.H], seed, grain });
    gl.readPixels(0, 0, packed.w, packed.h, gl.RGBA, gl.UNSIGNED_BYTE, out);
  }
}
