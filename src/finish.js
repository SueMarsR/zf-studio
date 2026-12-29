// The subject is rendered in linear light. Keep the backdrops in display
// space so their palette stays stable when the key light moves.
export const vertexShader = `
varying vec2 st;
void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export const fragmentShader = `
varying vec2 st;
uniform sampler2D mainA, mainB, mirrorMap;
uniform float aspect, split, level, reach, radius, reflection, tableY, scaleImage;
uniform bool compare, difference, thumbnail;
uniform vec3 foot;
uniform vec4 bodyA, bodyB;
uniform vec2 ring;
uniform int preset;
uniform mat4 unproject;
uniform vec3 eye;
uniform vec2 tableCenter;
float sq(float x){return x*x;}
float grain(vec2 p){return fract(52.982 * fract(dot(p, vec2(.06711056, .00583715))))-.5;}
float disc(vec2 p, float r, float blur){return 1.-smoothstep(r-blur, r+blur, length(p));}
float roundedBox(vec2 p, vec2 b, float f){
  vec2 d=abs(p)-b+f;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-f;
}
vec3 film(vec4 p){
  return sRGBTransferOETF(vec4(ACESFilmicToneMapping(max(vec3(0.),p.rgb/max(p.a,.001))),1.)).rgb;
}
vec3 background(vec2 uv){
  vec2 p=(uv-.5)*vec2(aspect,1.);
  float horizon=smoothstep(.23,.51,uv.y);
  float halo=exp(-2.8*dot(p-vec2(-.07,.03),p-vec2(-.07,.03)));
  float falloff=exp(-4.*sq(uv.x-.46)-2.8*sq(uv.y-.48));
  vec3 bg;
  if(preset == 0){
    vec3 wall=mix(vec3(.042,.061,.092),vec3(.385,.480,.59),falloff*halo);
    wall+=vec3(.055,.066,.081)*exp(-8.*sq(uv.x-.32)-7.*sq(uv.y-.54));
    float pool=exp(-4.*sq(uv.x-.45)-18.*sq(uv.y-.3));
    vec3 table=vec3(.027,.038,.062)+vec3(.32,.397,.49)*pool;
    bg=mix(table,wall,horizon);
  }else if(preset == 1){
    vec3 wall=mix(vec3(.014,.031,.082),vec3(.116,.395,.694),halo*falloff);
    float w=abs(p.y-.235-.08*p.x);
    float v=abs(p.y-1.4*p.x+.69);
    wall+=(vec3(.25,.55,.93)*exp(-16.*w)+vec3(.63,.87,1.)*(exp(-175.*w)+.65*exp(-1600.*sq(w))));
    wall+=vec3(.35,.69,1.)*(.7*exp(-9.*v)+.94*exp(-145.*v));
    bg=mix(vec3(.009,.023,.057)+vec3(.016,.054,.113)*falloff, wall, smoothstep(.31,.47,uv.y));
  }else if(preset == 2){
    bg=mix(vec3(.63,.568,.48),vec3(1.,.962,.87),.6*halo+.42);
    float a=p.x-.48*p.y;
    float bars=exp(-155.*sq(a+.36))+exp(-135.*sq(a-.27))+exp(-115.*sq(p.y+.13*p.x-.34));
    bg-=vec3(.163,.152,.13)*bars*smoothstep(.04,.46,uv.y);
    bg+=vec3(.06,.07,.09)*(1.-horizon);
  }else{
    vec2 sun=p-vec2(-.177,.205);
    bg=mix(vec3(.203,.041,.051),vec3(1.,.484,.144),exp(-3.*dot(sun,sun)));
    bg=mix(bg,vec3(1.,.905,.68),disc(sun,.275,.002));
    bg=mix(vec3(.32,.026,.013)+vec3(.49,.118,.05)*falloff,bg,smoothstep(.31,.36,uv.y));
  }
  return bg;
}
void main(){
  vec4 a=texture2D(mainA,st);
  if(thumbnail){
    gl_FragColor=vec4(film(a),a.a);
    return;
  }
  vec4 b=compare ? texture2D(mainB,st) : a;
  vec4 subject=compare && st.x>split ? b : a;
  vec3 bg=background(st);
  vec4 target=unproject*vec4(st*2.-1.,0.,1.);
  vec3 ray=normalize(target.xyz/target.w-eye);
  if(eye.y > tableY && ray.y<-.00001){
    vec2 hit=eye.xz+(tableY-eye.y)*ray.xz/ray.y;
    vec4 body = compare && st.x>split ? bodyB : bodyA;
    float d = max(0.,roundedBox(hit-vec2(body.x+body.y*.5,-23.),vec2(body.y*.5-1.,18.),9.));
    if(body.w>0.){
      float grip=max(0.,roundedBox(hit-vec2(body.x+body.w*.5,0.),vec2(body.w*.5-1.,21.),10.));
      d=min(d,grip);
    }
    float barrelLength=reach-ring.x;
    float h=max(0.,roundedBox(hit-vec2(0.,ring.x+barrelLength*.52),
      vec2(radius*.40,barrelLength*.47),min(radius*.30,barrelLength*.4)));
    float bodyGap=max(0.,body.z-tableY), lensGap=max(0.,-radius-tableY);
    float soft=exp(-sq(d/(29.+bodyGap)))*.74 + exp(-sq(h/(36.+lensGap)))*.61;
    float contact=exp(-d/(5.+bodyGap))*.85*exp(-bodyGap*.044)+exp(-h/(7.+lensGap))*.72*exp(-lensGap*.072);
    if(foot.y>0.){
      float underFoot=max(0.,roundedBox(hit-vec2(0.,foot.x),foot.yz,min(4.,min(foot.y,foot.z))));
      contact+=.85*exp(-underFoot/7.);
    }
    if(ring.x>0.){
      float gap=max(0.,-ring.y-tableY);
      float underRing=max(0.,roundedBox(hit-vec2(0.,ring.x*.5),vec2(ring.y*.4,ring.x*.5),min(4.,ring.x*.45)));
      contact+=.65*exp(-underRing/(5.+gap)-gap*.06);
    }
    float shadow=1.-(1.-min(1.,soft)*.74)*(1.-min(.98,contact));
    float diffuse=preset==2?.54:.94;
    bg*=1.-shadow*diffuse;
    if(reflection>.0 && !compare){
      vec2 uv=vec2(st.x,1.-st.y);
      float offset=max(0.,(tableCenter.y-st.y)/scaleImage);
      float blur=clamp(.45+offset*11.,.0,4.4);
      vec4 mir=textureLod(mirrorMap,uv,blur);
      float fade=exp(-offset*5.2);
      float strength=(preset==1?.78:(preset==2?.075:(preset==3?.15:.39)));
      bg=mix(bg,film(mir)*.88,mir.a*strength*fade*reflection*(1.-shadow*.45));
    }
  }
  bg*=level;
  bg+=grain(gl_FragCoord.xy)*.012;
  vec3 result=mix(bg,film(subject),subject.a);
  if(compare && difference){
    result=mix(result,vec3(.04,.80,.75),max(0.,a.a-b.a)*.88);
    result=mix(result,vec3(1.,.58,.18),max(0.,b.a-a.a)*.88);
  }
  gl_FragColor=vec4(result,1.);
}`;
