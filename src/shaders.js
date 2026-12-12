'use strict';
const header = `#version 300 es
precision highp float;
precision highp int;
`;
const fullscreen =
  header +
  `
out vec2 uv;
void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const sceneUniforms = `
uniform vec3 eye,side,up,front,sun,key,ambient,haze;
uniform vec2 lens,screen;
uniform float tm,inside,storm,density,submerged,waterline,worklight,wetLens;
uniform sampler2D grain;
uniform int useMaps;
float sat(float x){return clamp(x,0.,1.);}
vec3 packLight(vec3 c){c=max(c,vec3(0));return sqrt(c/(1.+c));}
vec3 unpackLight(vec3 c){return c*c/max(vec3(.014),1.-c*c);}
`;
const skyFrag =
  header +
  sceneUniforms +
  `
uniform sampler2D skyTex,coastline;
in vec2 uv;
out vec4 outColor;
void main(){
  vec2 ndc=(uv*2.-1.)/lens;
  vec3 ray=normalize(front+side*ndc.x+up*ndc.y);
  float h=max(.01,ray.y);
  vec2 q=ray.xz/(h+.108)*.085;
  vec4 a=texture(grain,q+.0013*tm),b=texture(grain,q*2.72-vec2(.003*tm,0.));
  float cloud=smoothstep(.22,.725,.61*a.r+.28*b.r+.11*a.b);
  float edge=smoothstep(.26,.78,texture(grain,q+sun.xz*.02+.0013*tm).r);
  float l=sat(dot(ray,sun));
  vec3 c=mix(haze,ambient*.34,smoothstep(0.,.81,h));
  c=mix(c,c*(.36+.39*edge)+key*edge*.062,cloud*smoothstep(0.,.24,h));
  if(useMaps==1){
    bool dusk=key.r>2.;
    float s=(atan(ray.x,ray.z)-atan(sun.x,sun.z))*.15915494+.60;
    float v=asin(clamp(ray.y,-1.,1.))*.31830989;
    vec3 pano=texture(skyTex,vec2(s+.00028*tm,.50-v+(dusk?.068:.046))).rgb;
    vec3 radiance=pow(pano,vec3(3.8))*(dusk?vec3(1.42,1.13,1.06):vec3(1.28,1.54,1.92));
    c=mix(c,radiance,smoothstep(-.03,.18,h)*.91);
  }
  c+=key*(.09*pow(l,6.)+.31*pow(l,75.)+1.89*pow(l,680.)+6.*smoothstep(.9998,.99992,l))*(1.-cloud*.94);
  c+=key*.09*exp(-abs(ray.y-.04)*7.);
  // Static, distant glacial rim. Perspective changes as the camera moves above the waterline.
  if(useMaps==1&&ray.y<.57){
    vec3 coastlineRay=normalize(ray*650.+eye-vec3(0.,-5.,48.));
    float yaw=atan(coastlineRay.x,coastlineRay.z)/6.2831853;
    float u=abs(fract(yaw*2.+.384)*2.-1.);
    float extent=.52+.16*sin(yaw*12.566);
    float v=asin(clamp(coastlineRay.y,-1.,1.))/extent;
    vec4 r=texture(coastline,vec2(clamp(u,.001,.999),clamp(1.-v,.002,.998)));
    vec3 albedo=pow(r.rgb,vec3(2.4))*(key.r>2.?vec3(.82,.53,.45):vec3(.79,.85,.98));
    float air=.30+.49*exp(-max(0.,v)*4.5)+.13*pow(l,8.);
    vec3 layer=mix(albedo,haze+key*.075*pow(l,7.),air);
    c=mix(c,layer,r.a*smoothstep(-.013,.019,coastlineRay.y)*(1.-smoothstep(.9,1.,v)));
  }
  c+=storm*vec3(.86,.91,1.)*.84;
  if(inside>.5)c=haze;
  if(submerged>0.){
    float caustic=texture(grain,vec2(ray.x*.34+.007*tm,ray.z*.4+.004*tm)).r;
    c=haze*(.48+sat(.66+ray.y*1.31))+.31*key*pow(l,5.)*(1.-submerged*.66);
    c*=.77+.38*caustic;
  }
  outColor=vec4(packLight(c),1.);
}`;
const shadowPos = `
uniform vec3 shadowCenter,shadowX,shadowY,shadowZ;
vec3 shadowCoord(vec3 w){
  vec3 v=w-shadowCenter;
  return vec3(dot(v,shadowX),dot(v,shadowY),dot(v,shadowZ));
}`;
const shadowVert =
  header +
  shadowPos +
  `
layout(location=0)in vec3 pos;
void main(){gl_Position=vec4(shadowCoord(pos),1.);}
`;
const shadowFrag = header + `void main(){}`;
const geometryVert =
  header +
  sceneUniforms +
  `
layout(location=0)in vec3 pos;
layout(location=1)in vec3 norm;
layout(location=2)in vec2 coord;
layout(location=3)in vec3 tint;
layout(location=4)in float material;
out vec3 world,normal,albedo;
out vec2 st;
flat out int mat;
uniform int pass;
void main(){
  world=pos;normal=norm;st=coord;albedo=tint;mat=int(material+.5);
  if(mat==26){
    world.z+=.53*sin(pos.y*.77+pos.x+tm*.86)*smoothstep(-1.8,6.2,pos.y);
    world.x+=.28*sin(pos.y+tm*.63+pos.z*.47)*smoothstep(-1.8,6.,pos.y);
  }
  if(mat==10&&waterline<-.1){
    vec2 p=pos.xz;
    world.y+=.155*sin(p.x*.61+p.y*.37+tm*.92)+.101*sin(p.y*.92-p.x*.34+tm*1.28)+.05*sin(p.x*1.78-tm*1.48);
  }
  vec3 a=world-eye;float z=dot(a,front);
  gl_Position=vec4(vec2(dot(a,side),dot(a,up))*lens,1.00013334*z-.08000533,z);
  if(pass==2)gl_Position.z=(gl_Position.z+z)*.094-z;
}`;
const geometryFrag =
  header +
  sceneUniforms +
  shadowPos +
  `
in vec3 world,normal,albedo;
in vec2 st;
flat in int mat;
out vec4 outColor;
uniform int pass,lights,quality;
uniform vec3 lp[14],lc[14];
uniform sampler2D shadowTex,mirrorTex,letters;
uniform sampler2D plating,plateNormal,blueSheet,blueNormal,chipped,worn;
uniform sampler2D equipmentColor,equipmentNormal,equipmentMask;
vec3 tangentDetail(vec3 N,vec2 uv,vec3 tex,float strength){
  vec3 a=dFdx(world),b=dFdy(world);
  vec2 x=dFdx(uv),y=dFdy(uv);
  vec3 p=cross(b,N),q=cross(N,a);
  vec3 T=p*x.x+q*y.x,B=p*x.y+q*y.y;
  float l=inversesqrt(max(.000000001,max(dot(T,T),dot(B,B))));
  return normalize(N+strength*l*(T*(tex.r*2.-1.)-B*(tex.g*2.-1.)));
}
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
float shadeMap(vec3 w,vec3 n){
  vec3 q=shadowCoord(w+n*.037)*.5+.5;
  if(min(q.x,q.y)<.002||max(q.x,q.y)>.998||q.z>1.)return 1.;
  float bias=.00043+.00074*(1.-sat(dot(n,sun)));
  float sum=0.;vec2 texel=1./vec2(textureSize(shadowTex,0));
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    float d=texture(shadowTex,q.xy+texel*vec2(i,j)*1.25).r;
    sum+=step(q.z-bias,d);
  }
  return sum*.111111;
}
vec3 roughNormal(vec3 n,float h){
  vec3 dx=dFdx(world),dy=dFdy(world);
  vec3 a=cross(dy,n),b=cross(n,dx);float det=dot(dx,a);
  vec3 g=(dFdx(h)*a+dFdy(h)*b)*sign(det);
  return normalize(n-clamp(g/max(abs(det),1e-9),vec3(-.9),vec3(.9)));
}
float seam(vec2 t,vec2 scale,float width){
  vec2 q=t/scale;
  vec2 d=abs(fract(q+.5)-.5)*scale;
  return 1.-smoothstep(0.,width+min(.027,length(fwidth(t))*.55),min(d.x,d.y));
}
vec3 surface(vec3 N,vec3 V,vec3 L,vec3 base,vec3 f0,float r){
  vec3 H=normalize(V+L);
  float nl=max(.0001,dot(N,L)),nv=max(.001,dot(N,V)),nh=sat(dot(N,H)),vh=sat(dot(V,H));
  float a=max(.019,r*r),d=nh*nh*(a*a-1.)+1.;
  float D=a*a/(3.141593*d*d);
  float k=(r+1.)*(r+1.)*.125;
  float G=1./(mix(nv,1.,k)*mix(nl,1.,k));
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
  return (base*.63+min(vec3(8.),.25*D*G*F))*nl;
}
void main(){
  if(pass==1&&(mat==10||world.y<waterline+.051))discard;
  vec3 V=eye-world;
  float dist=length(V);V/=max(.0001,dist);
  vec3 N=normalize(normal);
  if(mat==8&&texture(letters,st).a<.45)discard;
  bool hand=pass==2;
  float scale=hand?4.8:1.;
  vec2 uv=st*scale;
  vec2 longUV=world.xz*.071+world.y*vec2(.021,.049);
  vec4 a=texture(grain,uv*.24+vec2(.13,.59));
  vec4 b=texture(grain,uv*1.67);
  vec4 q=texture(grain,longUV);
  vec4 streak=texture(grain,uv*vec2(.52,.054));
  float grit=a.r*.6+b.r*.4-.5,salt=streak.r-.5;
  vec3 paint=albedo;
  float metal=.28,r=.42,bump=.005*(grit+b.g*.1),oc=1.,wet=0.;
  bool emitter=mat==7||mat==11||mat==12;
  if(mat==0||mat==3||mat==5){
    metal=mat==5?.81:.31;r=mat==5?.32:.46;
    float rust=smoothstep(.54,.71,a.r*.55+streak.r*.37+b.g*.08);
    float scuff=smoothstep(.7,.82,b.r*.48+a.a*.36+streak.g*.16);
    paint=mix(paint,vec3(.37,.197,.086),rust*(hand?.22:.65));
    paint=mix(paint,vec3(.72),scuff*.6);
    paint*=1.+salt*.34+grit*.38;
    if(mat==3){
      float stripe=smoothstep(.16,.31,abs(fract(st.x/.256)-.5));
      float fade=1.-smoothstep(.025,.12,fwidth(st.x));
      paint*=1.-stripe*.21*fade;
      bump-=stripe*.027*fade;
    }
  }else if(mat==1||mat==14||mat==9){
    metal=.03;r=.81;bump=grit*.047+a.g*.0018;
    float groove=seam(st,vec2(2.6,1.5),.016);
    if(mat==1){paint*=1.-groove*.57;bump-=.01*groove;}
    paint*=1.+grit*.52+salt*.34;
    if(mat==14)paint=mix(paint,vec3(.78,.85,.87),smoothstep(.4,.75,N.y+grit));
  }else if(mat==2||mat==13){
    vec2 tile=vec2(2.41,3.87);
    float groove=seam(st,tile,.015);
    vec2 corner=abs(fract(st/tile+.5)-.5)*tile;
    float bolt=1.-smoothstep(.018,.034,length(corner-.075));
    float band=seam(st,tile,.043)-groove;
    r=.54;metal=.39;
    paint*=1.-.64*groove+.095*band-.48*bolt+grit*.6+salt*.25;
    bump=.024*grit-.018*groove+.003*band+.006*bolt;
    if(mat==13){
      float grid=seam(uv,vec2(.086,.143),.021);
      paint*=.25+.86*grid;bump+=.016*grid;r=.53;
    }else{
      wet=smoothstep(.33,.6,q.r*.65+q.b*.35+grit*.15);
      r=mix(.49,.158,wet);bump*=1.-wet*.83;
    }
  }else if(mat==4||mat==17){
    metal=.015;r=mat==17?.81:.63;
    paint*=1.+grit*.32;
    if(mat==17){
      float thread=sin(uv.x*375.)*sin(uv.y*331.);
      bump+=thread*.00045;paint*=1.+thread*.084;
    }
  }else if(mat==6||mat==23){
    metal=.36;r=.134;
    paint*=.82+salt*.41+sin(st.y*8.+q.b*8.+tm*.67)*.054;
  }else if(mat==10){
    vec4 wave=texture(grain,world.xz*vec2(.049,.076)+tm*.012);
    bump=(wave.r-.5)*.37+.068*texture(grain,world.xz*.21-tm*.023).r;
    float foam=smoothstep(.64,.79,wave.r);
    if(waterline<-.1){
      vec2 p=world.xz;
      vec2 slope=vec2(.095,.057)*cos(p.x*.61+p.y*.37+tm*.92)+vec2(-.034,.093)*cos(p.y*.92-p.x*.34+tm*1.28);
      slope.x+=.089*cos(p.x*1.78-tm*1.48);
      N=normalize(vec3(-slope.x,1.,-slope.y));
      vec4 ripple=texture(grain,p*vec2(.21,.52)-tm*.031);
      foam=smoothstep(.58,.74,wave.r*.54+ripple.r*.46+(world.y-waterline)*.21);
      bump=bump*.44+.022*ripple.r;
    }
    paint+=vec3(foam*.43);metal=.27;r=.24;
  }else if(mat==8){
    metal=.04;r=.59;paint*=1.+.23*grit;
  }
  if(useMaps==1){
    if(mat==2){
      vec2 panel=st*vec2(.1037,.0646);
      vec3 al=texture(plating,panel).rgb;
      vec3 sc=texture(worn,world.xz*.26).rgb;
      float gray=dot(al,vec3(.26,.62,.12));
      float wear=smoothstep(.31,.63,sc.g);
      paint*=clamp(.56+1.37*gray,.55,1.41)+wear*.24;
      paint+=max(vec3(0.),al-al.g)*.24;
      N=tangentDetail(N,panel,texture(plateNormal,panel).rgb,.77-.49*wet);
      r+=.065*wear;
    }else if(mat==0||mat==5||mat==3||mat==4){
      vec2 sheet=uv*.206+vec2(.002,.221);
      vec3 o=texture(blueSheet,sheet).rgb;
      vec3 wear=texture(chipped,uv*.472+.111).rgb;
      float flecks=smoothstep(.022,.19,wear.r-wear.g);
      float abrasion=smoothstep(.076,.32,o.r-o.b*.4);
      paint*=clamp(.69+o.g*.94+wear.g*.36,.74,1.34);
      paint=mix(paint,vec3(.68,.55,.41),.41*flecks+.23*abrasion);
      N=tangentDetail(N,sheet,texture(blueNormal,sheet).rgb,hand?.76:1.22);
      r=clamp(r+.28*(wear.g-.28)+.14*flecks,.17,.86);
    }else if(mat==1||mat==14){
      vec3 erode=texture(worn,uv*.057).rgb;
      paint*=.56+1.43*erode.g;
      bump+=(erode.g-.38)*.029;
    }
  }
  if(mat==19){
    vec3 arm=texture(equipmentMask,st).rgb;
    paint=texture(equipmentColor,st).rgb*1.12;
    metal=arm.b;r=clamp(arm.g,.17,.93);
    oc*=mix(.21,1.,arm.r);
    N=tangentDetail(N,st,texture(equipmentNormal,st).rgb,1.16);
    bump=0.;
  }
  if(hand)bump*=.051;
  if(mat!=8&&!emitter)N=roughNormal(N,bump);
  vec3 base=max(paint,vec3(.001));base*=base;
  float nv=sat(dot(N,V));
  float skyVis=clamp(.57+.43*N.y,.18,1.);
  if(!hand&&mat!=2&&mat!=10&&mat!=13)oc*=.64+.36*smoothstep(0.,.58,world.y);
  if(hand)oc=.88;
  float visibility=1.;
  if(!hand&&inside<.5&&quality>0)visibility=shadeMap(world,N);
  vec3 refl=reflect(-V,N);
  vec3 env=mix(haze*.39,ambient,smoothstep(-.22,.58,refl.y));
  if(inside>.5)env=mix(env,haze*2.,.45);
  vec3 f0=mix(vec3(.043),base,metal);
  vec3 kd=base*(1.-metal*.8);
  vec3 color=base*ambient*(skyVis*.9+.13)*oc;
  color+=surface(N,V,sun,kd,f0,r)*key*visibility*oc;
  for(int k=0;k<14;k++){
    if(k>=lights)break;
    vec3 v=lp[k]-world;
    float ds=dot(v,v);
    if(ds<244.)color+=surface(N,V,normalize(v),kd,f0,r)*lc[k]*(3./(.82+ds))*sat(1.-ds/244.);
  }
  if(worklight>.5&&!hand){
    float spot=dot(-V,front);
    float beam=smoothstep(.785,.95,spot)*.21+.72*smoothstep(.91,.988,spot)+.17*smoothstep(.98,.999,spot);
    color+=surface(N,V,V,kd,f0,max(.29,r))*vec3(1.,.96,.83)*(beam*1.59/(.77+dist*dist*.019));
  }
  float fres=pow(1.-nv,4.);
  color+=env*mix(f0,vec3(.63),fres)*(1.-r*.76)*oc;
  if(mat==24){
    vec2 rays=vec2(.031*world.z+.008*world.y+.004*tm,.001*world.y+tm*.002);
    float streak=texture(grain,rays).r;
    float haze=texture(grain,world.zy*.035+tm*vec2(.005,.009)).r;
    color=albedo*vec3(.28,1.1,1.34)*(.096+haze*.35+streak*streak*.79)*smoothstep(-15.,23.,world.y);
  }
  if(mat==26)color*=vec3(.48,1.27,.85);
  if(mat==10)color=mix(color,haze*.68,.26+.54*fres);
  if(mat==6||mat==23)color+=base*.44+ambient*.08;
  if(mat==23){
    // A refracted culture behind the pressure glass, with two layers at different depths.
    vec2 q=st+V.xy*.113;
    float haze=texture(grain,q*.24-vec2(.01,.04)*tm).r;
    float foliage=0.;
    for(int k=0;k<2;k++){
      float h=float(k);
      float f=q.x*(1.72+h)+sin(q.y*.77+h+tm*.58)*.13+.26*sin(q.y*.32+tm*.4)+h*.3;
      float top=1.42+5.62*fract(sin(floor(f)*52.34+h)*3523.76);
      float y=q.y/top;
      float pos=fract(f)-.5;
      float spread=(.056+.212*pow(abs(sin(7.*q.y+h*3.)),2.))*(1.-smoothstep(.51,1.,y));
      foliage+=max(0.,1.-smoothstep(.0,.034,abs(pos)-spread))*step(y,1.)*(.42+.43*h);
    }
    float plankton=smoothstep(.75,.88,texture(grain,st*vec2(.73,.46)-vec2(.012,.16)*tm).g);
    color+=vec3(.001,.29,.186)*(.28+.69*haze)+vec3(.162,.75,.59)*plankton;
    color*=1.-.71*min(1.,foliage);
  }
  if(pass==0&&quality>0&&mat==2&&N.y>.5){
    vec2 p=gl_FragCoord.xy/screen+N.xz*.061+vec2(grit,salt)*.004;
    vec3 reflection=unpackLight(textureLod(mirrorTex,clamp(p,.002,.998),mix(3.55,1.1,wet)).rgb);
    color=mix(color,reflection,(.14+.64*fres)*(.27+.68*wet));
  }
  if(mat==10&&waterline<-.1&&pass==0&&quality>0){
    vec2 p=gl_FragCoord.xy/screen+N.xz*vec2(.068,.144);
    vec3 mirror=unpackLight(textureLod(mirrorTex,clamp(p,.002,.998),1.1).rgb);
    color=mix(color,mirror,.26+fres*.55);
  }
  if(submerged>0.&&!emitter){
    vec2 p=world.xz+world.y*vec2(.61,-.41);
    vec4 ripple=texture(grain,p*.086+vec2(.007,.009)*tm);
    float bands=abs(texture(grain,p*.051+.2*ripple.r-tm*.005).r-.47);
    color*=vec3(.53,.98,1.11)*(1.+(.57-submerged*.46)*(1.-smoothstep(.005,.12,bands)));
  }
  if(emitter)color=base*(mat==11?5.8:mat==12?3.6:2.4)+base*.18;
  // Layer sea mist into the platform instead of erasing the cliffs at the horizon.
  float mist=inside>.5?1.:.72+.42*exp(-max(world.y,0.)*.16);
  float fog=1.-exp(-density*max(0.,dist-2.)*mist);
  vec3 fogColor=haze+key*.084*pow(sat(dot(-V,sun)),8.)+storm*vec3(.37,.41,.47);
  if(!hand)color=mix(color,fogColor,min(.984,fog));
  if(submerged>0.){
    vec2 shaft=vec2((V.x-.47*V.y)*.79+tm*.002,V.z*.12+tm*.003);
    float beams=smoothstep(.21,.78,texture(grain,shaft).r);
    color+=vec3(.021,.109,.125)*beams*sat(.65-V.y)*fog*(1.3-submerged);
  }
  outColor=vec4(packLight(color),1.);
}`;
const fxFrag =
  header +
  sceneUniforms +
  `
in vec3 world,normal,albedo;
in vec2 st;
flat in int mat;
out vec4 outColor;
void main(){
  vec2 q=st-.5;
  float rr=dot(q,q),fade=1.-smoothstep(.11,.25,rr);
  float d=length(eye-world);
  if(mat==25){
    float nv=abs(dot(normal,normalize(eye-world)));
    vec2 window=world.zy;
    float sunlight=texture(grain,vec2(window.x*.16+window.y*.034+tm*.008,window.y*.016)).r;
    float stain=texture(grain,window*vec2(.66,.079)).r;
    float edge=smoothstep(.405,.5,max(abs(q.x),abs(q.y)));
    float scratch=smoothstep(.74,.91,texture(grain,window*.39).g);
    float a=.16+.52*pow(1.-nv,3.)+.23*edge+.16*stain;
    vec3 tint=albedo*(.52+sunlight*.45+scratch*.25+.14*stain);
    outColor=vec4(tint,a);return;
  }
  if(mat==20){
    vec4 a=texture(grain,world.xz*vec2(.26,.32)+vec2(.193,.31)*tm);
    float b=texture(grain,world.xz*vec2(.34,.19)-tm*.21+a.r*.13).r;
    float foam=smoothstep(.58,.79,a.r*.35+b*.65);
    float pulse=.72+.28*sin(tm*11.);
    vec3 col=vec3(.14,.294,.35)*(.83+b)+vec3(.49,.56,.59)*foam;
    col+=vec3(.14,.026,.004)*pulse*smoothstep(.51,.78,a.r);
    outColor=vec4(col,.42+.37*foam);return;
  }
  if(mat==21){
    float radius=sqrt(rr);
    outColor=vec4(albedo*(1.-smoothstep(.0,.076,abs(radius-.394)))*.48,0.);return;
  }
  if(mat==22){
    vec2 coord=st*1.83+world.xz*.62;
    float n=texture(grain,coord*.4-tm*vec2(.062,.087)).r;
    float m=texture(grain,coord*1.02+vec2(.058,-.13)*tm).b;
    outColor=vec4(albedo*fade*exp(-rr*10.)*smoothstep(.26,.78,n*.71+m*.29)*.44,0.);return;
  }
  if(mat==16){
    outColor=vec4(vec3(.008,.011,.013),(.18*exp(-rr*15.)+.055*fade)*(1.-smoothstep(10.,53.,d)));
    return;
  }
  if(mat!=18&&mat!=15){
    outColor=vec4(albedo*exp(-d*density),0.);
    return;
  }
  float alpha=mat==18?fade*.44:fade*(.27*exp(-rr*11.)+.63*exp(-rr*88.));
  outColor=vec4(albedo*alpha*exp(-d*density),0.);
}`;
const bloomFrag =
  header +
  sceneUniforms +
  `
uniform sampler2D imageTex;
in vec2 uv;out vec4 outColor;
void main(){
  vec2 px=1./screen;
  vec3 sum=vec3(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 c=texture(imageTex,uv+vec2(x,y)*1.3*px).rgb;
    sum+=min(vec3(3.),max(vec3(0.),unpackLight(c)-.82));
  }
  outColor=vec4(sum/24.,1.);
}`;
const postFrag =
  header +
  sceneUniforms +
  `
uniform sampler2D imageTex,glowTex,zTex;
uniform float exposure,hurt,frost;
uniform int quality;
in vec2 uv;
out vec4 outColor;
float depth(vec2 p){return .04/max(.00006667,1.00006667-texture(zTex,p).r);}
float occ(vec2 p,float z){
  float dz=z-depth(p);
  return smoothstep(.008*z,.037*z,dz)*(1.-smoothstep(.045*z,.16*z,dz));
}
float luma(vec3 c){return dot(c,vec3(.24,.66,.10));}
vec3 film(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 px=1./screen;
  vec2 q=uv-.5;
  float r=length(q);
  vec2 tex=uv;
  float droplet=0.;
  if(wetLens>.5){
    vec2 grid=uv*vec2(screen.x/screen.y,1.)*8.83;
    vec2 id=floor(grid);
    float a=fract(sin(dot(id,vec2(15.2,37.41)))*1597.32);
    float age=fract(tm*.148+a*31.7);
    vec2 local=fract(grid)-vec2(.19+fract(a*8.3)*.62,.76-.49*age*age);
    local.x+=.031*sin(age*13.+a*33.);
    float r=length(local*vec2(1.,.73));
    float viscous=smoothstep(.19,.58,length(q))*smoothstep(.64,.81,a)*smoothstep(0.,.23,age)*(1.-smoothstep(.66,1.,age));
    float size=.053+.043*fract(a*71.);
    float mask=(1.-smoothstep(size*.7,size,r))*viscous;
    tex=clamp(tex-mask*local*.065,.001,.999);
    droplet=mask*smoothstep(.45*size,.74*size,r)*max(0.,local.y*12.);
  }
  float d=depth(tex);
  vec3 center=texture(imageTex,tex).rgb;
  vec3 c=center;
  if(quality>0){
    vec3 a=texture(imageTex,tex+vec2(px.x,0)).rgb;
    vec3 b=texture(imageTex,tex-vec2(px.x,0)).rgb;
    vec3 f=texture(imageTex,tex+vec2(0,px.y)).rgb;
    vec3 g=texture(imageTex,tex-vec2(0,px.y)).rgb;
    vec3 blur=(a+b+f+g)*.25;
    float diff=abs(luma(center-blur));
    c=mix(center,blur,.52*smoothstep(.052,.25,diff)-.12);
    c.r=mix(c.r,texture(imageTex,tex+q*px*1.25).r,r*.68);
    c.b=mix(c.b,texture(imageTex,tex-q*px*1.25).b,r*.68);
  }
  c=unpackLight(max(c,vec3(0.)));
  if(quality>0&&d>.1&&d<54.){
    float ao=0.;
    for(int k=0;k<4;k++){
      float a=float(k)*2.39996;
      vec2 delta=vec2(cos(a),sin(a))*(.0042+.003*float(k))*vec2(screen.y/screen.x,1.);
      ao+=max(0.,occ(tex+delta,d)+occ(tex-delta,d)-.27);
    }
    c*=1.-.104*ao;
  }
  vec3 glow=textureLod(glowTex,tex,1.).rgb*.17+textureLod(glowTex,tex,2.4).rgb*.26+textureLod(glowTex,tex,4.1).rgb*.57;
  c+=glow*.88+droplet*vec3(.45,.61,.69);
  c*=exposure*(1.-dot(q,q)*.75);
  c=film(c);
  c=mix(vec3(luma(c)),c,1.045);
  c+=vec3(-.011,.005,.017)*(1.-c);
  c=pow(max(c,vec3(.0001)),vec3(.454545));
  float noise=texture(grain,gl_FragCoord.xy/512.+fract(tm*vec2(3.17,7.31))).g-.5;
  c+=noise*.031;
  float rim=smoothstep(.19,.64,r);
  c=mix(c,vec3(.75,.068,.015),rim*hurt*.73);
  c=mix(c,vec3(.5,.73,.85),rim*frost*.51);
  outColor=vec4(c,1.);
}`;

// Software adapters and older mobile GPUs use one forward pass. Keep the same
// geometry, environment maps, interactive highlights and depth, with no readback.
const simpleSky =
  header +
  sceneUniforms +
  `
uniform sampler2D skyTex,coastline;
uniform float exposure;
in vec2 uv;out vec4 outColor;
void main(){
  if(inside>.5){outColor=vec4(sqrt(haze),1.);return;}
  vec2 ndc=(uv*2.-1.)/lens;
  vec3 ray=normalize(front+side*ndc.x+up*ndc.y);
  vec3 c=sqrt(haze)*1.09;
  if(useMaps==1){
    float yaw=atan(ray.x,ray.z)*.15915494;
    float pitch=asin(clamp(ray.y,-1.,1.));
    vec3 sky=texture(skyTex,vec2(yaw-atan(sun.x,sun.z)*.15915494+.60,.55-pitch*.31831)).rgb;
    c=mix(c,sky*vec3(.93,.99,1.11),smoothstep(.02,.38,ray.y));
    float v=pitch/(.52+.16*sin(yaw*12.566));
    vec4 mountain=texture(coastline,vec2(abs(fract(yaw*2.+.384)*2.-1.),clamp(1.-v,.002,.998)));
    vec3 tint=key.r>2.?vec3(1.,.81,.65):vec3(.84,.94,1.07);
    c=mix(c,mountain.rgb*tint,.72*mountain.a*smoothstep(0.,.25,v)*(1.-smoothstep(.86,1.,v)));
  }
  float rim=max(0.,dot(ray,sun));
  c+=key*(.11*pow(rim,12.)+.3*pow(rim,74.))+storm*.38;
  outColor=vec4(c*sqrt(exposure),1.);
}`;
const simpleFrag =
  header +
  sceneUniforms +
  `
in vec3 world,normal,albedo;in vec2 st;
flat in int mat;
out vec4 outColor;
uniform int pass,lights;
uniform vec3 lp[4],lc[4];
uniform float exposure,hurt,frost;
uniform sampler2D letters,plating,blueSheet,worn,equipmentColor;
void main(){
  if(mat==8&&texture(letters,st).a<.42)discard;
  bool hand=pass==2;
  vec3 V=eye-world;
  float dist=length(V);
  V/=max(.0001,dist);
  vec3 paint=albedo;
  vec3 N=normalize(normal);
  if(mat==2){
    vec2 p=st*vec2(.1037,.0646);
    vec3 tx=texture(plating,p).rgb;
    paint*=clamp(.61+1.43*tx.g,.58,1.42);
  }else if(mat==1||mat==14){
    paint*=.56+1.43*texture(worn,st*.057).g;
  }else if(mat<6){
    vec3 tx=texture(blueSheet,st*(hand?.86:.206)+.002).rgb;
    paint*=.76+.94*tx.g;
    paint+=.28*max(tx-tx.g,vec3(0.));
    if(mat==3)paint*=.79+.21*smoothstep(.19,.34,abs(fract(st.x*3.9)-.5));
  }
  if(mat==19)paint=texture(equipmentColor,st).rgb;
  vec3 illumination=ambient*(.73+.35*N.y)+.19+.55*key*sat(dot(N,sun));
  vec3 highlights=vec3(0.);
  for(int k=0;k<4;k++){
    if(k>=lights)break;
    vec3 delta=lp[k]-world;
    float ds=dot(delta,delta);
    illumination+=lc[k]*(1.99/(1.5+ds))*sat(dot(N,delta)*inversesqrt(max(.01,ds))+.13);
  }
  float rim=1.-sat(dot(V,N));
  float wet=mat==2||mat==10||mat==6?1.:.21;
  highlights+=ambient*(.024+.18*wet)*rim*rim;
  float sheen=sat(dot(reflect(-V,N),sun));
  sheen*=sheen;sheen*=sheen;sheen*=sheen;
  highlights+=key*sheen*sheen*.17*wet;
  vec3 c=paint*paint*illumination+highlights;
  if(mat==7||mat==11||mat==12)c=albedo*albedo*3.68;
  if(mat==6||mat==23)c+=paint*paint*.48;
  if(mat==24)c=paint*.56;
  if(!hand)c=mix(c,haze,sat(1.-exp(-density*max(0.,dist-1.5))));
  vec2 off=gl_FragCoord.xy/screen-.5;
  float v=dot(off,off);
  c*=exposure*(1.-.61*v);
  c=sqrt(clamp(1.55*c/(.91+c),0.,1.));
  float border=sat(v*2.43-.21);
  c=mix(c,vec3(.75,.068,.015),border*hurt*.73);
  c=mix(c,vec3(.5,.73,.85),border*frost*.51);
  outColor=vec4(c,1.);
}`;
