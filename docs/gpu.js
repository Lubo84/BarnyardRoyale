// Hardware path uses the same indexed scene and projection as the software renderer.
export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in vec4 origin;
layout(location=4) in vec4 turn;
layout(location=5) in vec4 flags;
uniform vec4 view,lens;
uniform sampler2D heights;
flat out vec2 style;
uniform float clock;
uniform vec3 camera;
out vec3 world,base,N;
out float distanceZ;
vec2 rot(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec3 pose(vec3 a){
 a.xy=rot(a.xy,flags.zw);
 a.yz=rot(a.yz,turn.zw);
 a.xz=rot(a.xz,turn.xy);
 return a;
}
float ground(vec2 q){
 return 3.75*sin(q.x*.029)*cos(q.y*.03)+2.55*sin(q.y*.052+q.x*.012)+1.32*cos(q.x*.065+q.y*.035)+1.6*sin(q.x*.044-q.y*.049);
}
void main(){
 world=origin.xyz+pose(p)*origin.w;
 style=flags.xy;
 if(flags.x==1.){
  vec2 data=texelFetch(heights,ivec2((world.xz+288.)*.5),0).rg;
  world.y=data.x;
  base=vec3(data.y/255.);
  N=vec3(0.,1.,0.);
 }else{
 N=pose(normal);
 base=tint/255.;
 if(flags.x==3.){
  world.y=ground(world.xz)+p.y;
  world.x+=sin(world.z*2.+world.x*.6+clock*2.6)*max(0.,p.y)*.24;
 }
 }
 vec3 w=world-camera;
 float z=dot(w.xz,vec2(view.x,-view.y));
 distanceZ=z;
 gl_Position=vec4(dot(w.xz,view.yx)*lens.x,w.y*lens.y+z*lens.z,z*1.0018-.48,z);
}`
export const fragment=`#version 300 es
precision highp float;
uniform vec4 view;
flat in vec2 style;
uniform vec3 camera;
uniform sampler2D terrain;
uniform sampler2D grain;
in vec3 world,base,N;
in float distanceZ;
out vec4 frag;
void main(){
 vec3 col;
 if(style.x==1.){
  vec3 tex=texture(terrain,world.xz/512.+.5).rgb;
  float g=texture(grain,world.xz*.146).r-.5;
  float noise=texture(grain,world.xz*.006).r-.5;
  col=tex*(base.x*255.+g*.25+noise*.18);
  vec2 diff=(world.xz-view.zw);
  float along=dot(diff,vec2(.82,-.57));
  float width=dot(diff,vec2(.57,.82));
  col*=1.-.43*(1.-smoothstep(.05,.39,abs(width)))*smoothstep(-.32,.08,along)*(1.-smoothstep(1.48,1.86,along));
 }else if(style.x==2.){
  col=base;
 }else{
  vec3 n=normalize(N);
  vec3 sun=normalize(vec3(-.545,.744,.39));
  vec3 eye=normalize(camera-world);
  float lit=dot(n,sun);
  float ambient=.64+.155*n.y;
  vec3 cool=vec3(.91,.995,1.18);
  col=base*(ambient*cool+vec3(1.05,1.,.91)*.54*max(0.,lit+.085));
  float rim=pow(clamp(1.-abs(dot(n,eye)),0.,1.),3.)*clamp(n.y+.52,0.,1.);
  col+=vec3(1.,.92,.73)*rim*clamp(lit+.54,0.,1.)*.52;
  col+=vec3(1.,.94,.71)*pow(max(0.,dot(n,normalize(eye+sun))),28.)*.105;
  // Soft reflected pasture light underneath characters and scenery.
  col+=vec3(.045,.049,.019)*max(0.,-n.y)+vec3(.014,.021,.045)+style.y/255.;
 }
 // Warmer light near the horizon. Retain contrast at combat range.
 float mist=smoothstep(18.,188.,distanceZ);
 vec3 air=mix(vec3(.57,.80,.96),vec3(.84,.90,.98),smoothstep(.0,1.,dot(normalize(world-camera),vec3(-.814,0.,.581))));
 frag=vec4(mix(col,air,mist),1.);
}`
// Player position is independent of camera heading and wind time.
export function hardware(){
 let canvas=document.createElement('canvas')
 let gl=canvas.getContext('webgl2',{alpha:true,failIfMajorPerformanceCaveat:true,antialias:false,powerPreference:'high-performance'})
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048)return null
 let pr=gl.createProgram()
 for(let [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))return null
  gl.attachShader(pr,sh)
 }
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null
 gl.useProgram(pr)
 let loc=Object.fromEntries(['heights','view','lens','camera','terrain','grain','clock'].map(n=>[n,gl.getUniformLocation(pr,n)]))
 gl.enable(gl.DEPTH_TEST)
 // One submission per visible mesh. Pack the transform and flash per instance.
 const batches=[],stream=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,stream)
 let capacity=1024
 gl.bufferData(gl.ARRAY_BUFFER,capacity*48,gl.STREAM_DRAW)
 return {
 canvas,
 heights(grid){
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,289,289,0,gl.RG,gl.FLOAT,grid)
  for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST)
  gl.uniform1i(loc.heights,2)
 },
 texture(unit,src){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(unit?loc.grain:loc.terrain,unit)
 },
 upload(s){
  let vao=gl.createVertexArray()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(s.v),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(s.i),gl.STATIC_DRAW)
  for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  for(let i=3;i<6;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}
  return {vao,count:s.i.length,used:0,poses:new Float32Array(48)}
 },
 begin(w,h,f,hor,x,y,z,u,v,m){
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(loc.camera,x,y,z);gl.uniform4f(loc.view,u,v,m.me.x,m.me.z)
  gl.uniform1f(loc.clock,m.t);gl.uniform4f(loc.lens,2*f/w,2*f/h,1-2*hor/h,0)
 },
 model(info,x,y,z,yaw,scale,pitch,mode,flash,roll){
  if(!info.used)batches.push(info)
  if(info.used===info.poses.length){
   const larger=new Float32Array(info.used*2);larger.set(info.poses);info.poses=larger
  }
  let a=info.poses,i=info.used
  a[i++]=x;a[i++]=y;a[i++]=z;a[i++]=scale
  a[i++]=Math.cos(yaw);a[i++]=Math.sin(yaw);a[i++]=Math.cos(pitch);a[i++]=Math.sin(pitch)
  a[i++]=mode;a[i++]=flash;a[i++]=Math.cos(roll);a[i++]=Math.sin(roll)
  info.used=i
 },
 flush(){
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  let total=0
  for(const b of batches)total+=b.used
  while(total>capacity*12)capacity*=2
  gl.bufferData(gl.ARRAY_BUFFER,capacity*48,gl.STREAM_DRAW)
  let offset=0
  for(const b of batches){
   gl.bufferSubData(gl.ARRAY_BUFFER,offset,b.poses,0,b.used)
   offset+=b.used*4
  }
  offset=0
  for(const b of batches){
   gl.bindVertexArray(b.vao)
   for(let i=3;i<6;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,offset+(i-3)*16)
   gl.drawElementsInstanced(gl.TRIANGLES,b.count,gl.UNSIGNED_INT,0,b.used/12)
   offset+=b.used*4;b.used=0
  }
  batches.length=0
 }
 }
}
