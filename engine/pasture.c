// Small depth-buffered software renderer for browsers with and without GPU access.
// Pixel memory is little endian RGBA. Screen position and colour are interpolated
// in screen space; world-space terrain texture samples use reciprocal depth.
typedef unsigned int U;
typedef struct {float x,y,z,nx,ny,nz,r,g,b;} Vertex;
typedef struct {float x,y,d,r,g,b;} P;
static U buf[900000],grass[2048*2048],detail[512*512];
static float depth[900000];
static P pts[50000];
static float X,Y,Z,Ux,V,F,H,half;
static int W,B;
static float slopeX,slopeZ,hx,hz;
extern unsigned char __heap_base;
#define API __attribute__((visibility("default")))
API void slope(float x,float z){slopeX=x;slopeZ=z;}
API void actor(float x,float z){hx=x;hz=z;}
API U base(){return (U)&__heap_base;}
API U pixels(){return (U)buf;}
API U texture(){return (U)grass;}
API U grain(){return (U)detail;}
static inline float sat(float x){return __builtin_fminf(1,__builtin_fmaxf(0,x));}
static inline int start(float y,int limit){return (int)__builtin_fminf(limit,__builtin_fmaxf(0,__builtin_ceilf(y)));}
static inline U ch(float v){return (U)__builtin_fminf(255,__builtin_fmaxf(0,v));}
API void begin(int w,int h,float f,float hor,float x,float y,float z,float u,float v){
 W=w; B=h; F=f; H=hor; half=w*.5f; X=x;Y=y;Z=z;Ux=u;V=v;
 __builtin_memset(buf,0,w*h*4); __builtin_memset(depth,0,w*h*4);
}
static inline void draw(P a,P b,P c,int terrain){
 if(a.y>b.y){P t=a;a=b;b=t;}if(b.y>c.y){P t=c;c=b;b=t;}if(a.y>b.y){P t=a;a=b;b=t;}
 int top=start(a.y,B),bot=start(c.y,B);
 if(bot<=top)return;
 float spanY=c.y-a.y,dyb=b.y-a.y,spanX=c.x-a.x,dxb=b.x-a.x;
 float area=dxb*spanY-spanX*dyb;
 if(__builtin_fabsf(area)<.015f)return;
 float q=1/area;
 #define GRAD(k) float k##x=((b.k-a.k)*spanY-(c.k-a.k)*dyb)*q,k##y=((c.k-a.k)*dxb-(b.k-a.k)*spanX)*q;
 GRAD(d) GRAD(r) GRAD(g) GRAD(b)
 float longS=spanX/spanY, sa=dyb>0?dxb/dyb:0, sb=c.y>b.y?(c.x-b.x)/(c.y-b.y):0;
 for(int j=top;j<bot;j++){
  float rel=j-a.y,x1=a.x+longS*rel,x2=j<b.y?a.x+rel*sa:b.x+sb*(j-b.y);
  int l=start(__builtin_fminf(x1,x2),W),r=start(__builtin_fmaxf(x1,x2),W);
  float off=l-a.x,d=a.d+dx *off+dy*rel,red=a.r+rx*off+ry*rel,green=a.g+gx*off+gy*rel,blue=a.b+bx*off+by*rel;
  int k=j*W+l;
  for(int i=l;i<r;i++,k++,d+=dx,red+=rx,green+=gx,blue+=bx){
   if(d<=depth[k])continue;
   depth[k]=d;
   if(terrain){
    float dist=1.f/d,t=(i-half)/F;
    float wx=X+(Ux+V*t)*dist,wz=Z+(Ux*t-V)*dist;
    U tex=grass[(((int)(wz*4)+1024)&2047)*2048+(((int)(wx*4)+1024)&2047)];
    float n=1;
    if(dist<48){
      int ii=(int)(wx*75+65536),jj=(int)(wz*75+65536);
      n+=((int)(detail[(jj&511)*512+(ii&511)]&255)-128)*.00084f*sat((48-dist)*.032f);
    }
    float light=red*n,fog=green;
    if(dist<9){
     float a=(wx-hx)*.82f-(wz-hz)*.57f,b=(wx-hx)*.57f+(wz-hz)*.82f;
     light*=1-.41f*sat((.39f-__builtin_fabsf(b))*3.75f)*sat((a+.28f)*3)*sat((1.86f-a)*3);
    }
    buf[k]=ch((tex&255)*light+fog*137)|(ch(((tex>>8)&255)*light+fog*199)<<8)|(ch(((tex>>16)&255)*light+fog*237)<<16)|0xff000000u;
   }else buf[k]=ch(red)|(ch(green)<<8)|(ch(blue)<<16)|0xff000000u;
  }
 }
}
static inline P project(P a){float s=F/a.d;return (P){half+a.x*s,H-a.y*s,1.f/a.d,a.r,a.g,a.b};}
static inline P clip(P a,P b){
 float t=(.24f-a.d)/(b.d-a.d);return (P){a.x+t*(b.x-a.x),a.y+t*(b.y-a.y),.24f,a.r+t*(b.r-a.r),a.g+t*(b.g-a.g),a.b+t*(b.b-a.b)};
}
static void near(P a,P b,P c,int terrain){
 P list[3]={a,b,c},out[5];int count=0;
 for(int i=0;i<3;i++){
  P p=list[i],q=list[(i+1)%3];
  if(p.d>=.24f)out[count++]=project(p);
  if((p.d>=.24f)!=(q.d>=.24f))out[count++]=project(clip(p,q));
 }
 for(int i=2;i<count;i++)draw(out[0],out[i-1],out[i],terrain);
}
API void mesh(Vertex* vs,int count,U* ix,int len,float x,float y,float z,float co,float si,float cp,float sp,float scale,int mode,float flash,float cr,float sr){
 if(count>50000)return;
 float xx=x-X,yy=y-Y,zz=z-Z;
 for(int i=0;i<count;i++){
  Vertex a=vs[i];
  if(mode==3)a.y+=slopeX*(a.x-2.5f)+slopeZ*(a.z-2.5f);
  if(sr!=0){float ox=a.x,on=a.nx;a.x=ox*cr-a.y*sr;a.y=a.y*cr+ox*sr;a.nx=on*cr-a.ny*sr;a.ny=a.ny*cr+on*sr;}
  float t=a.z*cp+a.y*sp;
  float wx=xx+(co*a.x-si*t)*scale,wz=zz+(si*a.x+co*t)*scale,wy=yy+(cp*a.y-sp*a.z)*scale;
  float d=wx*Ux-wz*V;
  P p={wx*V+wz*Ux,wy,d,0,0,0};
  float fog=sat((d-24)*.0058f);fog*=.68f+.32f*fog;
  if(mode==1){p.r=(1-fog)*a.r;p.g=fog;}
  else{
   float nz=cp*a.nz+sp*a.ny,ny=cp*a.ny-sp*a.nz,nx=co*a.nx-si*nz;nz=si*a.nx+co*nz;
   float sun=-.545f*nx+.744f*ny+.39f*nz;
   float lum=.675f+.155f*ny+.435f*sat(sun+.06f);
   float rim=sat(1.f+nx*Ux-nz*V);rim=rim*rim*rim*sat(ny+.42f)*sat(sun+.57f);
   if(mode==2){lum=1;rim=0;}
   float shine=rim*76+flash;
   p.r=(1-fog)*(a.r*lum+shine)+137*fog;
   p.g=(1-fog)*(a.g*lum+shine*.91f+3)+199*fog;
   p.b=(1-fog)*(a.b*(lum*.76f+.24f)+shine*.68f+10*(1-sun))+237*fog;
  }
  pts[i]=p;
 }
 for(int i=0;i<len;i+=3){
   P a=pts[ix[i]],b=pts[ix[i+1]],c=pts[ix[i+2]];
   if(a.d<.24f||b.d<.24f||c.d<.24f){if(a.d>=.24f||b.d>=.24f||c.d>=.24f)near(a,b,c,mode==1);continue;}
   a=project(a);b=project(b);c=project(c);
   if((a.x<0&&b.x<0&&c.x<0)||(a.x>=W&&b.x>=W&&c.x>=W)||
      (a.y<0&&b.y<0&&c.y<0)||(a.y>=B&&b.y>=B&&c.y>=B))continue;
   draw(a,b,c,mode==1);
 }
}
