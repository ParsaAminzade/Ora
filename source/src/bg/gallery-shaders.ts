// Shader backgrounds for the gallery. Shadertoy style: mainImage, iTime, iResolution, iMouse
// (iMouse.xy follows the pointer; nothing needs a click). Each is kept light enough for a laptop
// at 30 fps, and dark or soft enough in the middle that Ora's cards stay readable on top.

const NOISE = `
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
`;

/** The developer's own black hole (the first version), as written. */
export const SH_BLACKHOLE = `// سیاه‌چاله: موس کمی می‌کشدش
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }

vec3 sky(vec2 s){
  vec3 c = vec3(.012,.016,.03) + vec3(.05,.03,.09)*pow(fbm(s*1.6+4.), 2.2)*1.6
         + vec3(.0,.04,.05)*pow(fbm(s*2.4-9.), 3.)*1.2;
  for(float i=0.; i<3.; i++){
    float sc = 12. + i*20.;
    vec2 g = s*sc + i*17.;
    vec2 id = floor(g), f = fract(g) - .5;
    float r = h(id + i);
    vec2 off = (vec2(h(id+3.1), h(id+7.7)) - .5)*.7;
    float d = length(f - off);
    float b = pow(.014/(d + .008), 1.7) * step(.78, r) * (.35 + .65*h(id+9.));
    c += mix(vec3(.6,.72,1.), vec3(1.,.8,.55), h(id+5.)) * b * (1. - .2*i);
  }
  return c;
}

vec3 heat(float x){ return mix(vec3(1.,.92,.75), vec3(.95,.32,.05), smoothstep(1.2, 4.5, x)); }

void mainImage(out vec4 fragColor, in vec2 fragCoord){
  vec2 uv = (fragCoord - .5*iResolution.xy)/iResolution.y;
  vec2 o = vec2(.35*sin(iTime*.12), .12*sin(iTime*.17+1.));
  if(iMouse.x + iMouse.y > 1.){
    vec2 m = (iMouse.xy - .5*iResolution.xy)/iResolution.y;
    vec2 pull = m - o;
    o += pull * .3 / (1. + length(pull)*1.5);
  }
  float mass = 1.;
  vec2 p = uv - o;
  float d = length(p) + 1e-4;
  float te2 = .045*mass;
  float rs = .42*sqrt(te2);
  vec2 s = uv - te2*p/(d*d);
  vec3 col = sky(s*.9 + vec2(iTime*.003, 0.));
  float x = d/rs;
  col *= mix(vec3(1.,.35,.2), vec3(1.), smoothstep(1.,4.,x)) * smoothstep(.98, 2.2, x);
  float tilt = .2;
  vec2 q = vec2(p.x, p.y/tilt);
  float dd = length(q)/rs;
  float a = atan(q.y, q.x) - iTime*1.1/pow(max(dd,1.), 1.5);
  float n = fbm(vec2(cos(a), sin(a))*2.5 + dd*5.);
  float dop = pow(1. + .7*(-q.x/(dd*rs)), 2.);
  float band = smoothstep(1.25, 1.7, dd) * smoothstep(5.8, 2.6, dd);
  float B = 1.5*pow(dd, -1.6) * (.45 + 1.1*n) * dop;
  float behind = smoothstep(-.01, .015, p.y);
  float vis = mix(1., smoothstep(rs*.98, rs*1.05, d), behind);
  vec3 disk = heat(dd) * B * band * vis;
  float x2 = d/rs;
  float hb = smoothstep(1.02, 1.3, x2) * smoothstep(2.7, 1.4, x2);
  float topw = .25 + .75*smoothstep(-.5*rs, .8*rs, p.y);
  float n2 = fbm(vec2(atan(p.y,p.x)*2. - iTime*.7, x2*6.));
  vec3 halo = heat(x2*1.6) * hb * topw * (.8 + 1.2*n2) * 1.1 * pow(x2, -1.2) * (1. + .5*(-p.x/d));
  float ring = exp(-pow((d - rs*1.3)/(rs*.07), 2.));
  col = col*smoothstep(rs*.98, rs*1.03, d) + disk + halo*.9 + vec3(1.,.85,.6)*ring*.55;
  col = 1. - exp(-col*1.25);
  col *= smoothstep(1.5, .3, length(uv));
  col += (h(fragCoord + iTime) - .5)*.015;
  fragColor = vec4(pow(col, vec3(.95)), 1.);
}
`;

/** The bigger, lensed version of the same black hole (Gargantua-like), without the drag-zoom. */
export const SH_GARGANTUA = `// گارگانتوا: نیمه‌ی پشتی دیسک بالای سایه خم می‌شود
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
float PX = .001;
vec3 sky(vec2 s){
  vec3 c = vec3(.012,.016,.03) + vec3(.05,.03,.09)*pow(fbm(s*1.6+4.), 2.2)*1.6 + vec3(.0,.04,.05)*pow(fbm(s*2.4-9.), 3.)*1.2;
  c *= .55 + .45*smoothstep(.3, .65, fbm(s*3.3+21.));
  for(float i=0.; i<3.; i++){
    float sc = 12.*pow(1.9, i);
    vec2 g = s*sc + i*17.;
    vec2 id = floor(g), f = fract(g) - .5;
    float r = h(id + i);
    vec2 off = (vec2(h(id+3.1), h(id+7.7)) - .5)*.7;
    float d = length(f - off);
    float k = PX*sc;
    float b = pow(1.2*k/(d + .7*k), 1.7) * step(.78, r) * (.35 + .65*h(id+9.));
    c += mix(vec3(.6,.72,1.), vec3(1.,.8,.55), h(id+5.)) * b * pow(.75, i);
  }
  return c;
}
vec3 heat(float t){
  vec3 c = mix(vec3(.55,.08,.01), vec3(1.,.45,.08), smoothstep(0., .35, t));
  c = mix(c, vec3(1.,.85,.6), smoothstep(.35, .7, t));
  return mix(c, vec3(.85,.9,1.), smoothstep(.75, 1.2, t));
}
vec4 disk(vec2 q, float tilt){
  float r = length(q);
  float rin = 2.2, rout = 6.2;
  float band = smoothstep(rin, rin + .35, r) * smoothstep(rout, rout*.5, r);
  if(band <= 0.) return vec4(0.);
  float a = atan(q.y, q.x) - iTime*1.4*pow(rin/r, 1.5);
  vec2 cs = vec2(cos(a), sin(a));
  float n = fbm(cs*2.5 + r*5.);
  float n2 = fbm(cs*7. + vec2(r*13., -r*6.) + 7.);
  float fil = .5 + .5*sin(r*22. + n*10.);
  float dens = (.35 + 1.1*n) * (.55 + .7*n2) * (.7 + .4*fil);
  float shade = max(.8 + .6*(n2 - n), .2);
  float rs = r*2.6;
  float v = sqrt(.5/(rs - 1.));
  float gam = inversesqrt(1. - v*v);
  float beta = v*(-q.x/r)*sqrt(1. - tilt*tilt);
  float g = sqrt(1. - 1./rs)/(gam*(1. - beta));
  float xx = r/(rin*.8);
  float T = pow(xx, -.75)*pow(max(1. - inversesqrt(xx), 0.), .25)/.49;
  float B = 1.4*T*T*g*g*g*dens*band*shade;
  return vec4(heat(T*g*.85)*B, clamp(.9*dens*band, 0., .97));
}
void mainImage(out vec4 fragColor, in vec2 fragCoord){
  vec2 uv = (fragCoord - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  PX = 1./iResolution.y;
  float R = .2;
  vec2 m = iMouse.x + iMouse.y > 1. ? (iMouse.xy - .5*iResolution.xy)/iResolution.y : vec2(0.);
  vec2 o = vec2(.1*sin(t*.12), .04*sin(t*.17 + 1.)) + m*.04;
  vec2 p = uv - o;
  float rl = .08*sin(t*.05);
  p = mat2(cos(rl), -sin(rl), sin(rl), cos(rl))*p;
  float d = length(p) + 1e-5;
  float x = d/R;
  float tilt = .17 + .04*sin(t*.07);
  float tE2 = pow(1.25*R, 2.);
  vec2 b = p - tE2*p/(d*d);
  float sOut = smoothstep(R - PX, R + PX, d);
  vec3 col = sky(b*.9 + vec2(t*.003, 0.));
  col *= mix(vec3(1.,.35,.2), vec3(1.), smoothstep(1., 3., x)) * smoothstep(1., 1.8, x);
  col *= sOut;
  vec2 qb = vec2(b.x, b.y/tilt)/R;
  vec4 far = disk(qb, tilt) * smoothstep(-.05, .05, qb.y) * sOut;
  far *= mix(.7, 1., smoothstep(1.2*R, 1.3*R, d));
  col = col*(1. - far.a) + far.rgb;
  float ang = atan(p.y, p.x);
  float rn = .6 + .8*fbm(vec2(cos(ang), sin(ang))*3. + t*.2);
  float dopR = .55 + .45*(-p.x/d);
  float w1 = max(.025*R, 1.5*PX), w2 = max(.006*R, 1.2*PX), w3 = max(.0015*R, PX);
  float rings = .55*exp(-pow((d - 1.03*R)/w1, 2.)) + .45*exp(-pow((d - 1.008*R)/w2, 2.)) + .30*exp(-pow((d - 1.002*R)/w3, 2.));
  col += vec3(1.,.82,.6)*rings*dopR*rn;
  col += vec3(1.,.55,.25)*.05*exp(-max(d - R, 0.)/(.8*R))*sOut;
  vec2 qn = vec2(p.x, p.y/tilt)/R;
  float w = smoothstep(-1.2, 0., qn.y);
  vec2 bn = p - w*tE2*p/(d*d);
  vec2 qN = vec2(bn.x, bn.y/tilt)/R;
  vec4 near = disk(qN, tilt) * (1. - smoothstep(-.05, .05, qN.y)) * mix(1., sOut, w);
  col = col*(1. - near.a) + near.rgb;
  col = 1. - exp(-col*1.25);
  col *= smoothstep(1.5, .3, length(uv));
  col += (h(fragCoord + t) - .5)*.015;
  fragColor = vec4(pow(col, vec3(.95)), 1.);
}
`;

export const SH_NEBULA = `// سحابی: ابرهای رنگی آرام در فضای عمیق
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime*.02;
  vec2 m = (iMouse.xy/iResolution.xy - .5)*.15;
  vec2 q = uv*1.4 + m;
  float n1 = fbm(q*1.2 + vec2(t, -t*.6));
  float n2 = fbm(q*2.1 + n1*1.6 - vec2(t*.8, t*.3));
  float n3 = fbm(q*3.7 + n2 - t);
  vec3 c = vec3(.01,.012,.03);
  c += vec3(.38,.12,.55)*pow(n2, 3.)*1.8;
  c += vec3(.05,.35,.55)*pow(n1*n3, 2.)*2.2;
  c += vec3(.9,.45,.3)*pow(n3, 6.)*1.4;
  for(float i=0.; i<2.; i++){
    vec2 g = uv*(40. + i*60.) + i*13.;
    vec2 id = floor(g), f = fract(g) - .5;
    float r = h(id);
    float d = length(f - (vec2(h(id+3.), h(id+5.)) - .5)*.7);
    c += vec3(.9,.92,1.)*step(.9, r)*pow(.02/(d+.01), 1.6)*(.5+.5*sin(iTime*(1.+3.*r)+r*30.))*(1.-.4*i);
  }
  c *= smoothstep(1.4, .2, length(uv));
  o = vec4(1. - exp(-c*1.4), 1.);
}
`;

export const SH_OCEAN_SUNSET = `// غروب دریا: خورشید پایین، موج‌های آرام
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  float hz = .42;
  vec3 skyTop = vec3(.10,.08,.22), skyMid = vec3(.62,.28,.32), skyLow = vec3(1.,.62,.32);
  vec3 c;
  vec2 sun = vec2(.18*sin(t*.01), hz - .02);
  if(uv.y > hz){
    float y = (uv.y - hz)/(1. - hz);
    c = mix(skyLow, skyMid, smoothstep(0., .35, y));
    c = mix(c, skyTop, smoothstep(.3, 1., y));
    float cl = fbm(vec2(p.x*2. + t*.01, y*6.));
    c = mix(c, c*vec3(.7,.55,.65), smoothstep(.5, .8, cl)*smoothstep(.05, .4, y)*.7);
    float sd = length(p - vec2(sun.x, sun.y - .5 + hz*.0));
    vec2 sp = vec2(p.x - sun.x, uv.y - hz);
    float s = length(sp*vec2(1., 1.8));
    c += vec3(1.,.8,.5)*smoothstep(.09, .08, s);
    c += vec3(1.,.55,.25)*.35*exp(-s*6.);
  } else {
    float y = (hz - uv.y)/hz;
    float z = 1./(y + .03);
    vec2 wp = vec2(p.x*z*.6, z*1.2);
    float w = fbm(wp*1.3 + vec2(t*.06, t*.18)) + .5*fbm(wp*3. - vec2(t*.1, t*.3));
    c = mix(vec3(.55,.24,.28), vec3(.06,.07,.16), smoothstep(0., .7, y));
    float glint = pow(max(0., 1. - abs(p.x - sun.x)*(1.6 + y*6.)), 3.) * smoothstep(.45, 1., w);
    c += vec3(1.,.7,.4)*glint*(1. - y)*1.2;
    c += vec3(.9,.5,.35)*.15*smoothstep(.6, 1.1, w)*(1. - y);
  }
  c *= mix(.75, 1., smoothstep(1.3, .2, length(p)));
  o = vec4(pow(c, vec3(1.05)), 1.);
}
`;

export const SH_MOUNTAINS = `// کوه‌ها در شامگاه: لایه‌های کوه، مه، و اولین ستاره‌ها
${NOISE}
float ridge(float x, float s){ return fbm(vec2(x*s, s*3.)) ; }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime*.004;
  float mx = (iMouse.x/iResolution.x - .5);
  vec3 c = mix(vec3(.95,.55,.38), vec3(.14,.12,.28), smoothstep(.15, .85, uv.y));
  c = mix(c, vec3(.04,.05,.12), smoothstep(.6, 1., uv.y));
  vec2 g = fc/iResolution.y*90.; vec2 id = floor(g);
  c += step(.985, h(id))*smoothstep(.55, .9, uv.y)*(.5+.5*sin(iTime*2.+h(id)*40.))*.8;
  for(float i=0.; i<5.; i++){
    float depth = i/4.;
    float par = mx*.06*(1. + i);
    float x = p.x + par + t*(1. + i);
    float hgt = .62 - i*.1 + (ridge(x + i*3.7, 1.2 + i*.6) - .5)*(.35 - i*.03);
    vec3 col = mix(vec3(.55,.35,.45), vec3(.05,.04,.09), depth);
    float a = smoothstep(hgt + .002, hgt - .002, uv.y);
    float fog = exp(-(hgt - uv.y)*6.)*.25*(1. - depth);
    c = mix(c, col + vec3(.8,.5,.4)*fog, a);
  }
  o = vec4(c, 1.);
}
`;

export const SH_RAIN_CITY = `// شب بارانی: نورهای محو شهر پشت شیشه
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  vec3 c = mix(vec3(.02,.03,.06), vec3(.05,.04,.08), uv.y);
  for(float i=0.; i<26.; i++){
    vec2 pos = vec2(h(vec2(i, 1.))*2.2 - 1.1, h(vec2(i, 7.))*.7 - .45);
    pos.x += sin(t*.05 + i)*.02;
    float r = .03 + .07*h(vec2(i, 3.));
    float d = length(p - pos);
    vec3 hue = mix(vec3(1.,.55,.25), vec3(.35,.6,1.), step(.6, h(vec2(i, 9.))));
    hue = mix(hue, vec3(1.,.3,.45), step(.85, h(vec2(i, 11.))));
    float b = smoothstep(r, r*.6, d)*.35 + exp(-d/r*2.)*.12;
    c += hue*b*(.7 + .3*sin(t*.4 + i));
  }
  vec2 g = vec2(p.x*38., p.y*3. + t*1.6);
  vec2 id = floor(g);
  float sp = h(id);
  float y = fract(g.y + sp*10.);
  float streak = smoothstep(.0, .04, y)*smoothstep(.25, .04, y)*step(.82, sp)*smoothstep(.45, .5, abs(fract(g.x) - .5) + .45);
  c += vec3(.55,.6,.7)*streak*.18;
  float drops = smoothstep(.78, .82, fbm(p*14. + vec2(0., t*.02)));
  c += vec3(.4,.45,.55)*drops*.06;
  c *= smoothstep(1.5, .3, length(p));
  o = vec4(c, 1.);
}
`;

export const SH_FOREST = `// مه جنگل: لایه‌های درخت در مه سبز صبحگاهی
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime*.01;
  float mx = iMouse.x/iResolution.x - .5;
  vec3 c = mix(vec3(.36,.46,.40), vec3(.10,.16,.15), uv.y);
  c += vec3(.6,.65,.45)*.25*exp(-length(p - vec2(.35, .25))*2.5);
  for(float i=0.; i<5.; i++){
    float depth = i/4.;
    float x = p.x*(3. + i*2.) + mx*(.2 + i*.25) + i*11.;
    float cell = floor(x), f = fract(x) - .5;
    float th = .35 + .25*h(vec2(cell, i)) - depth*.12;
    float base = .1 + depth*.06;
    float w = .18 + .12*h(vec2(cell, i + 4.));
    float y = uv.y - base;
    float tri = abs(f)*(1. + 1.4*y/th) < w*(1. - y/th)*1.6 ? 1. : 0.;
    float jag = .02*sin(y*90. + cell);
    tri *= step(0., y)*step(y, th + jag);
    float ground = smoothstep(base + .01, base - .01, uv.y);
    vec3 col = mix(vec3(.22,.30,.27), vec3(.03,.06,.06), depth);
    float a = max(tri, ground);
    c = mix(c, col, a*(.55 + .45*depth));
    c = mix(c, vec3(.55,.62,.55), (1. - depth)*.08*fbm(vec2(p.x*2. + t*(i+1.), uv.y*4.)));
  }
  float mist = fbm(vec2(p.x*1.5 + iTime*.015, uv.y*3.));
  c = mix(c, vec3(.62,.68,.6), smoothstep(.45, .8, mist)*.18*(1. - uv.y));
  o = vec4(c, 1.);
}
`;

export const SH_BREATH = `// نفس: گرادیان نرم که خیلی آرام جابه‌جا می‌شود
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  float t = iTime*.05;
  vec2 a = vec2(.25 + .15*sin(t), .3 + .2*cos(t*.8));
  vec2 b = vec2(.75 + .15*cos(t*.7), .7 + .15*sin(t*1.1));
  vec2 c2 = vec2(.5 + .3*sin(t*.5 + 2.), .5 + .3*cos(t*.6 + 1.));
  vec3 A = vec3(.20,.16,.36), B = vec3(.10,.26,.34), C = vec3(.36,.18,.24);
  float wa = 1./(.02 + pow(distance(uv, a), 2.));
  float wb = 1./(.02 + pow(distance(uv, b), 2.));
  float wc = 1./(.02 + pow(distance(uv, c2), 2.));
  vec3 col = (A*wa + B*wb + C*wc)/(wa + wb + wc);
  col *= .85 + .15*sin(iTime*.4);
  col += (fract(sin(dot(fc, vec2(12.9898,78.233)))*43758.5453) - .5)*.012;
  o = vec4(col, 1.);
}
`;

export const SH_SAND = `// شن: رنگ گرم کاغذی با دانه‌ی ریز، بدون حرکت حواس‌پرت‌کن
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = fc/iResolution.y;
  float n = fbm(p*3. + iTime*.005);
  vec3 c = mix(vec3(.36,.29,.23), vec3(.22,.18,.15), uv.y*.7 + n*.35);
  float dune = sin(p.y*28. + fbm(p*2.)*6. + p.x*3.);
  c += vec3(.05,.04,.03)*smoothstep(.6, 1., dune)*.6;
  c += (h(fc) - .5)*.035;
  o = vec4(c, 1.);
}
`;

export const SH_LAVA = `// لاوا: حباب‌های گرم که به هم می‌چسبند و جدا می‌شوند
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime*.25;
  vec2 m = (iMouse.xy - .5*iResolution.xy)/iResolution.y;
  float f = 0.;
  for(float i=0.; i<7.; i++){
    vec2 c = vec2(sin(t*(.5 + i*.13) + i*1.7)*.7, cos(t*(.4 + i*.11) + i*2.3)*.42);
    float r = .09 + .05*sin(i*3.1);
    f += r*r/dot(p - c, p - c);
  }
  f += .012/dot(p - m, p - m);
  vec3 bg = mix(vec3(.12,.03,.08), vec3(.03,.02,.06), length(p));
  vec3 lava = mix(vec3(.95,.35,.12), vec3(1.,.75,.3), smoothstep(1.2, 3., f));
  float edge = smoothstep(.9, 1.05, f);
  vec3 c = mix(bg, lava, edge);
  c += vec3(1.,.4,.2)*.25*smoothstep(.4, 1., f)*(1. - edge);
  o = vec4(c*.9, 1.);
}
`;

export const SH_SYNTH = `// سینت‌ویو: خورشید نئونی و زمین شطرنجی دهه‌ی هشتاد
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  float hz = .0;
  vec3 c;
  if(p.y > hz){
    c = mix(vec3(.35,.08,.35), vec3(.04,.02,.12), smoothstep(0., .5, p.y));
    vec2 sp = p - vec2(0., .2);
    float s = length(sp);
    vec3 sun = mix(vec3(1.,.85,.3), vec3(1.,.25,.55), smoothstep(.22, -.15, sp.y));
    float cut = step(.5, fract(sp.y*22. - t*.3)) + step(0., sp.y);
    c = mix(c, sun, smoothstep(.28, .275, s)*min(cut, 1.));
    c += vec3(1.,.3,.6)*.25*exp(-s*4.);
  } else {
    float z = .25/(hz - p.y + .001);
    vec2 g = vec2(p.x*z, z + t*.8);
    vec2 gl = abs(fract(g) - .5);
    float line = smoothstep(.06*z*.3, 0., min(gl.x, gl.y)*.9);
    c = vec3(.04,.01,.08) + vec3(.9,.2,.8)*line*smoothstep(8., 1., z)*.8;
    c += vec3(.6,.15,.5)*.4*exp(-(hz - p.y)*8.);
  }
  c *= smoothstep(1.4, .3, length(p*vec2(.8, 1.)));
  o = vec4(c, 1.);
}
`;

export const SH_HOLO = `// هولوگرام: رنگ‌های صدفی که مثل پارچه موج برمی‌دارند
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 m = (iMouse.xy/iResolution.xy - .5);
  float t = iTime*.08;
  float n = fbm(p*1.8 + vec2(t, -t) + m*.3);
  float n2 = fbm(p*2.6 + n*2. - t);
  float k = n2*4. + p.x*1.5 + t*2.;
  vec3 c = .5 + .5*cos(6.2832*(vec3(0., .33, .67) + k));
  c = mix(vec3(.07,.07,.11), c, .32);
  float sheen = pow(max(0., sin(n2*9. + t*3.)), 6.);
  c += sheen*.18;
  c *= .55 + .45*smoothstep(1.3, .1, length(p));
  o = vec4(c*.75, 1.);
}
`;

export const SH_QUIET = `// شب ساکت: تقریباً سیاه، فقط کمی حرکت در دوردست
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float n = fbm(p*1.3 + iTime*.01);
  vec3 c = vec3(.018,.02,.028) + vec3(.03,.035,.06)*pow(n, 2.5);
  c += (h(fc + floor(iTime*12.)) - .5)*.008;
  o = vec4(c, 1.);
}
`;

export const SH_CONTOUR = `// نقشه‌ی ارتفاع: خطوط طلایی ظریف روی زمینه‌ی تیره
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 m = (iMouse.xy - .5*iResolution.xy)/iResolution.y;
  float e = fbm(p*1.6 + iTime*.012) + .25*exp(-dot(p - m, p - m)*6.);
  float lv = e*18.;
  float w = fwidth(lv);
  float dl = .5 - abs(fract(lv) - .5);
  float line = 1. - smoothstep(0., w*1.2, dl);
  float lv5 = lv/5.; float w5 = fwidth(lv5);
  float major = 1. - smoothstep(0., w5*1.6, .5 - abs(fract(lv5) - .5));
  vec3 c = vec3(.035,.035,.045);
  c += vec3(.85,.7,.45)*(line*.14 + major*.22);
  c *= smoothstep(1.4, .2, length(p));
  o = vec4(c, 1.);
}
`;

export const SH_FIREFLIES = `// کرم شب‌تاب: نقطه‌های نورانی که دنبال موس می‌آیند
float h1(float n){ return fract(sin(n)*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 m = (iMouse.xy - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  vec3 c = mix(vec3(.02,.05,.05), vec3(.01,.02,.03), fc.y/iResolution.y);
  for(float i=0.; i<40.; i++){
    vec2 home = vec2(h1(i*7.1)*2. - 1., h1(i*3.3)*1.1 - .55) * vec2(iResolution.x/iResolution.y*.55, 1.);
    vec2 wob = vec2(sin(t*(.3 + h1(i)*.5) + i), cos(t*(.25 + h1(i+2.)*.4) + i*2.))*.08;
    vec2 pos = home + wob;
    vec2 tom = m - pos;
    pos += tom*.35*exp(-length(tom)*2.5);
    float d = length(p - pos);
    float pulse = .5 + .5*sin(t*(1. + h1(i+5.)*2.) + i*4.);
    c += vec3(.75,.95,.45)*(.0009/(d*d + .0004))*pulse*.6;
  }
  o = vec4(1. - exp(-c*1.2), 1.);
}
`;

export const SH_RIPPLE = `// آب: هر جا موس برود، موج آرام برمی‌دارد
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 m = (iMouse.xy - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  float d = length(p - m);
  float wave = sin(d*38. - t*3.)*exp(-d*3.)*.5;
  vec2 q = p + normalize(p - m + 1e-4)*wave*.02;
  float caust = fbm(q*4. + vec2(t*.05, t*.03));
  float c2 = fbm(q*8. - caust*1.5 + t*.04);
  vec3 c = mix(vec3(.02,.10,.16), vec3(.04,.22,.30), caust);
  c += vec3(.35,.7,.8)*pow(c2, 4.)*.9;
  c += vec3(.6,.85,.95)*max(wave, 0.)*.12;
  c *= smoothstep(1.5, .2, length(p));
  o = vec4(c, 1.);
}
`;

/* ---------- for people who code ---------- */
export const SH_CODERAIN = `// باران کد: ستون‌های کاراکتر که آرام پایین می‌ریزند
float h1(float n){ return fract(sin(n)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
// a made-up glyph: a 5x7 grid of on/off cells that changes now and then
float glyph(vec2 uv, float seed){
  vec2 g = floor(uv*vec2(5.,7.));
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.;
  return step(.5, h2(g + seed*13.1));
}
void mainImage(out vec4 o, in vec2 fc){
  float cell = max(14., iResolution.y/48.);
  vec2 c = floor(fc/cell), f = fract(fc/cell);
  float col = c.x;
  float speed = 3. + 6.*h1(col*7.3);
  float len = 8. + 14.*h1(col*3.1);
  float head = mod(iTime*speed + h1(col)*200., iResolution.y/cell + len*2.);
  float y = iResolution.y/cell - c.y;
  float d = head - y;
  float trail = d >= 0. && d < len ? 1. - d/len : 0.;
  float seed = floor(iTime*(1.5 + 3.*h1(c.x + c.y*31.))) + c.y*7. + col*3.;
  float g = glyph((f - vec2(.18,.12))/vec2(.64,.76), seed);
  vec3 green = vec3(.25,1.,.55);
  vec3 c3 = green*g*pow(trail, 1.6)*.9;
  c3 += vec3(.8,1.,.9)*g*step(0., d)*step(d, 1.)*.9;
  c3 += vec3(0.,.02,.01);
  o = vec4(c3*.85, 1.);
}
`;

export const SH_TERMINAL = `// ترمینال: صفحه‌ی سبز قدیمی با خط‌های کد و مکان‌نمای چشمک‌زن
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 q = uv - .5; q *= 1. + dot(q,q)*.12; vec2 cu = q + .5;
  float lineH = 1./38.;
  float scroll = iTime*.35;
  float ln = floor((1. - cu.y)/lineH + scroll);
  float ly = fract((1. - cu.y)/lineH + scroll);
  float indent = floor(h(vec2(ln, 3.))*4.)*.03;
  float len = .1 + .55*h(vec2(ln, 7.));
  float x = cu.x - .06 - indent;
  float words = step(.18, fract(x*18. + h(vec2(ln,1.))*3.)) * step(.2, h(vec2(floor(x*18. + h(vec2(ln,1.))*3.), ln)));
  float text = step(0., x)*step(x, len)*step(.3, ly)*step(ly, .72)*words;
  text *= step(.25, h(vec2(ln, 11.)));
  vec3 c = vec3(.01,.025,.015);
  vec3 tint = mix(vec3(.25,.95,.55), vec3(.95,.8,.35), step(.85, h(vec2(ln, 5.))));
  c += tint*text*.42;
  float cy = floor((1. - .82)/lineH);
  float cursor = step(abs(cu.x - .09), .008)*step(abs(cu.y - .18), lineH*.32)*step(.5, fract(iTime*1.1));
  c += vec3(.4,1.,.6)*cursor*.8;
  c *= .82 + .18*sin(fc.y*3.14159);
  c *= smoothstep(.75, .25, length(q));
  c *= step(0., cu.x)*step(cu.x, 1.)*step(0., cu.y)*step(cu.y, 1.);
  c += (h(fc + iTime) - .5)*.02;
  o = vec4(c, 1.);
}
`;

export const SH_NETWORK = `// شبکه: نقطه‌هایی که به نزدیک‌ترهایشان وصل می‌شوند
float h1(float n){ return fract(sin(n)*43758.5453); }
vec2 pt(vec2 cell){
  float n = dot(cell, vec2(17.1, 113.7));
  return cell + .5 + .38*vec2(sin(iTime*.25 + h1(n)*6.28), cos(iTime*.21 + h1(n + 1.)*6.28));
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba), 0., 1.)); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = fc/iResolution.y*7.;
  vec2 m = iMouse.xy/iResolution.y*7.;
  vec2 c = floor(p);
  float lines = 0., dots = 0.;
  vec2 me = pt(c);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 a = pt(c + vec2(i,j));
    dots += smoothstep(.07, .03, length(p - a));
    for(int k=0;k<2;k++){
      vec2 b = pt(c + vec2(i,j) + (k==0 ? vec2(1,0) : vec2(0,1)));
      float L = length(a - b);
      lines += smoothstep(.025, .0, seg(p, a, b))*smoothstep(1.6, .6, L)*.55;
    }
  }
  float near = exp(-length(p - m)*1.2);
  vec3 col = vec3(.02,.03,.06) + vec3(.35,.6,1.)*lines*(.4 + .8*near) + vec3(.7,.85,1.)*dots*(.6 + .6*near);
  o = vec4(col, 1.);
}
`;

/* ---------- for gamers ---------- */
export const SH_PIXEL_SUNSET = `// غروب پیکسلی: منظره‌ی ۸ بیتی با رنگ‌های محدود
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h(vec2(i,0.)), h(vec2(i+1.,0.)), f); }
float bayer(vec2 p){ vec2 a = mod(p, 4.); float b = mod(a.x + a.y*2., 4.); return (b*4. + mod(a.x*3. + a.y, 4.))/16.; }
void mainImage(out vec4 o, in vec2 fc){
  float px = max(3., floor(iResolution.y/180.));
  vec2 g = floor(fc/px);
  vec2 res = floor(iResolution.xy/px);
  vec2 uv = g/res;
  float t = iTime*.6;
  float sky = uv.y;
  vec3 pal[5]; pal[0]=vec3(.10,.06,.20); pal[1]=vec3(.30,.10,.35); pal[2]=vec3(.75,.25,.35); pal[3]=vec3(1.,.55,.30); pal[4]=vec3(1.,.85,.45);
  float s = clamp((1. - sky)*4.2 - .6 + bayer(g)*.9, 0., 4.);
  vec3 c = pal[int(s)];
  vec2 sun = vec2(.5, .42);
  float sd = length((uv - sun)*vec2(res.x/res.y, 1.));
  if(sd < .12 && fract(uv.y*30. - t*.2) > (sun.y - uv.y)*6. ) c = mix(vec3(1.,.9,.5), vec3(1.,.45,.4), clamp((sun.y + .12 - uv.y)/.24, 0., 1.));
  float st = step(.997, h(g)) * step(.62, uv.y);
  c += st*.8*step(.5, fract(iTime*.5 + h(g + 3.)));
  float m1 = .32 + .12*n1(g.x*.03 + t*.5) + .05*n1(g.x*.11 + t*.5);
  float m2 = .2 + .08*n1(g.x*.06 + 40. + t) + .03*n1(g.x*.2 + t);
  if(uv.y < m1) c = vec3(.18,.08,.22);
  if(uv.y < m2) c = vec3(.08,.04,.12);
  if(uv.y < .1){ float w = step(.5, fract(g.x*.05 + g.y*.3 + iTime*.8)); c = mix(vec3(.12,.06,.25), vec3(.75,.3,.45), w*step(abs(g.x/res.x - .5), .08 + (.1 - uv.y)*.6)); }
  o = vec4(c, 1.);
}
`;

export const SH_NEON_TUNNEL = `// تونل نئون: حلقه‌های نور که از کنارت رد می‌شوند
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 m = (iMouse.xy/iResolution.xy - .5)*.25;
  p += m;
  float a = atan(p.y, p.x), r = length(p);
  float z = 1.2/r + iTime*1.6;
  float rings = smoothstep(0., .05, abs(fract(z) - .5) - .44);
  float spokes = smoothstep(0., .025, abs(fract(a/6.2832*12. + iTime*.05) - .5) - .475);
  vec3 c1 = vec3(1.,.2,.7), c2 = vec3(.2,.8,1.);
  vec3 col = mix(c1, c2, .5 + .5*sin(z*.6))*rings + c2*spokes*.35;
  col *= smoothstep(0., .5, r)*.9;
  col += vec3(.6,.2,1.)*.03/(r + .15);
  o = vec4(col*.8, 1.);
}
`;

export const SH_PIXEL_SPACE = `// فضای پیکسلی: سیاره و ستاره‌ها مثل بازی‌های قدیمی
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void mainImage(out vec4 o, in vec2 fc){
  float px = max(3., floor(iResolution.y/200.));
  vec2 g = floor(fc/px), res = floor(iResolution.xy/px);
  vec2 p = (g - .5*res)/res.y;
  vec3 c = vec3(.03,.02,.07);
  for(float l=1.; l<4.; l++){
    vec2 q = g + vec2(iTime*l*2.5, 0.);
    vec2 cell = floor(q/(9.*l));
    float s = step(.93, h(cell + l)) * step(length(mod(q, 9.*l) - 4.5*l), .7);
    c += vec3(.8,.85,1.)*s*(.35*l);
  }
  vec2 pc = p - vec2(.25, .05);
  float r = length(pc);
  if(r < .22){
    float lat = pc.y/.22, lon = pc.x/.22;
    float band = vn(vec2(lon*2. + iTime*.05, lat*7.));
    vec3 pl = mix(vec3(.85,.45,.3), vec3(.95,.75,.45), floor(band*3.)/3.);
    float shade = clamp(dot(normalize(vec3(pc, sqrt(max(0., .0484 - r*r)))), normalize(vec3(-.6,.5,.6))), 0., 1.);
    pl *= floor((.25 + shade)*4.)/4.;
    c = pl;
  }
  float ring = abs(length(pc*vec2(1., 3.2)) - .33);
  if(ring < .018 && !(r < .22 && pc.y > 0.)) c = mix(c, vec3(.9,.8,.6), .85);
  o = vec4(c, 1.);
}
`;

/* ---------- for film lovers ---------- */
export const SH_PROJECTOR = `// نور پروژکتور: پرتو نور در سالن تاریک و ذره‌های غبار
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 src = vec2(.62*iResolution.x/iResolution.y, .45);
  vec2 d = p - src;
  float ang = atan(d.y, -d.x);
  float beam = smoothstep(.16, .0, abs(ang + .08)) * smoothstep(0., .4, -d.x);
  float flick = .85 + .15*h(vec2(floor(iTime*24.), 1.));
  vec3 c = vec3(.012,.01,.014);
  c += vec3(.75,.7,.6)*beam*.22*flick;
  for(float i=0.; i<60.; i++){
    vec2 dp = vec2(h(vec2(i,1.))*2.4 - 1.2, h(vec2(i,2.)) - .5);
    dp += vec2(sin(iTime*.1 + i), cos(iTime*.13 + i*1.7))*.05;
    vec2 dd = dp - src; float da = atan(dd.y, -dd.x);
    float inb = smoothstep(.16, .0, abs(da + .08))*smoothstep(0., .4, -dd.x);
    c += vec3(1.,.95,.85)*inb*.000035/(dot(p - dp, p - dp) + .00002);
  }
  vec2 sc = vec2(-.62*iResolution.x/iResolution.y + .05, .33);
  float screen = step(abs(p.x - sc.x), .06)*step(abs(p.y - sc.y + .33), .38);
  c += vec3(.5,.55,.65)*screen*.05*flick;
  c += vec3(.9,.85,.7)*exp(-length(d)*30.)*.6*flick;
  c += (h(fc + floor(iTime*24.)) - .5)*.03;
  c *= smoothstep(1.6, .3, length(p));
  o = vec4(c, 1.);
}
`;

export const SH_BOKEH = `// بوکه: نورهای محو گرم، مثل پس‌زمینه‌ی یک صحنه‌ی شبانه در فیلم
float h1(float n){ return fract(sin(n)*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec3 c = mix(vec3(.04,.025,.03), vec3(.01,.01,.02), fc.y/iResolution.y);
  for(float i=0.; i<36.; i++){
    float z = .3 + .7*h1(i*3.7);
    vec2 pos = vec2(h1(i)*2.4 - 1.2, h1(i*1.3)*1.2 - .6);
    pos.x += mod(iTime*.01*z + h1(i*5.), 2.4) - 1.2;
    pos.x = mod(pos.x + 1.2, 2.4) - 1.2;
    pos.y += sin(iTime*.2*z + i)*.02;
    float r = .03 + .09*z;
    float d = length(p - pos);
    float disc = smoothstep(r, r*.85, d)*(.55 + .45*smoothstep(r*.6, r, d));
    vec3 hue = mix(vec3(1.,.62,.3), vec3(1.,.85,.55), h1(i*9.));
    hue = mix(hue, vec3(.45,.6,1.), step(.82, h1(i*11.)));
    c += hue*disc*.22*(1.2 - z);
  }
  c += (fract(sin(dot(fc + iTime, vec2(12.9898,78.233)))*43758.5453) - .5)*.02;
  o = vec4(c, 1.);
}
`;

export const SH_NOIR = SH_RAIN_CITY.replace('// شب بارانی: نورهای محو شهر پشت شیشه', '// نوآر: همان شب بارانی، سیاه‌وسفید و با دانه‌ی فیلم')
  .replace('  o = vec4(c, 1.);\n}', '  float lum = dot(c, vec3(.3,.59,.11))*1.4;\n  lum += (h(fc + floor(iTime*24.)) - .5)*.05;\n  o = vec4(vec3(lum), 1.);\n}');

/* ---------- for readers and writers ---------- */
export const SH_CANDLE = `// شمع: شعله‌ای کوچک در تاریکی، با نوری که آرام می‌لرزد
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 base = vec2(-.35*iResolution.x/iResolution.y, -.22);
  float t = iTime;
  float flick = .85 + .1*vn(vec2(t*6., 0.)) + .05*sin(t*13.);
  vec2 q = p - base;
  q.x += (vn(vec2(q.y*6. - t*3., t)) - .5)*.02*smoothstep(0., .1, q.y);
  float flame = smoothstep(.022, .0, length(q*vec2(1., .45) - vec2(0., .035)) - .012);
  vec3 c = vec3(.02,.012,.01);
  float glow = exp(-length(p - base - vec2(0., .05))*3.2)*flick;
  c += vec3(1.,.55,.2)*glow*.5;
  c += vec3(1.,.8,.45)*flame*flick*1.2;
  c += vec3(.3,.5,1.)*smoothstep(.012, 0., length(q - vec2(0., .012)))*.4;
  float body = step(abs(q.x), .03)*step(q.y, -.002)*step(-.25, q.y);
  c = mix(c, vec3(.85,.78,.65)*(.25 + .6*glow), body);
  c += (h(fc + t) - .5)*.012;
  o = vec4(c, 1.);
}
`;

export const SH_INK = `// جوهر: ابرهای جوهر که آرام در آب باز می‌شوند
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime*.03;
  vec2 q = vec2(fbm(p*1.5 + t), fbm(p*1.5 - t + 4.));
  vec2 r = vec2(fbm(p*2. + q*2.2 + vec2(1.7, 9.2) + t*1.5), fbm(p*2. + q*2.2 + vec2(8.3, 2.8) - t));
  float f = fbm(p*1.8 + r*2.4);
  vec3 c = mix(vec3(.07,.08,.12), vec3(.2,.24,.38), f);
  c = mix(c, vec3(.45,.38,.58), smoothstep(.45, .85, f*f*1.6));
  c = mix(c, vec3(.02,.02,.04), smoothstep(.5, .1, length(r))*.5);
  c *= smoothstep(1.5, .2, length(p));
  o = vec4(c, 1.);
}
`;

/* ---------- for musicians ---------- */
export const SH_SOUNDWAVE = `// موج صدا: چند موج نورانی که مثل یک ملودی بالا و پایین می‌روند
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec3 c = vec3(.015,.012,.03);
  for(float i=0.; i<6.; i++){
    float f = 2. + i*1.3, sp = .8 + i*.35;
    float amp = (.06 + .03*sin(iTime*.7 + i))*smoothstep(1.1, 0., abs(p.x));
    float y = amp*sin(p.x*f*3.1416 + iTime*sp + i) + amp*.4*sin(p.x*f*7. - iTime*sp*1.7);
    float d = abs(p.y - y + (i - 2.5)*.012);
    vec3 hue = .5 + .5*cos(6.2832*(vec3(0., .33, .67) + i*.12 + iTime*.03));
    c += hue*.0028/(d + .002)*.35;
  }
  o = vec4(1. - exp(-c*1.3), 1.);
}
`;

/* ---------- for calm ---------- */
export const SH_BREATHE = `// نفس بکش: دایره‌ای که با ریتم ۴ ثانیه دم، ۴ نگه داشتن، ۶ بازدم بزرگ و کوچک می‌شود
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = mod(iTime, 14.);
  float k = t < 4. ? smoothstep(0., 4., t) : t < 8. ? 1. : 1. - smoothstep(8., 14., t);
  float R = .12 + .16*k;
  float d = length(p - vec2(0., .02));
  vec3 c = mix(vec3(.03,.05,.07), vec3(.02,.03,.05), length(p));
  c += vec3(.35,.7,.75)*smoothstep(R, R - .006, d)*.12;
  c += vec3(.5,.85,.9)*smoothstep(.006, 0., abs(d - R))*.35;
  c += vec3(.3,.6,.7)*exp(-max(d - R, 0.)*9.)*.12*(.5 + .5*k);
  o = vec4(c, 1.);
}
`;

/* ---------- from the research: what each kind of person really keeps ---------- */
export const SH_ANIME_SKY = `// آسمان انیمه‌ای: ابرهای بزرگ با سایه‌های تخت، غروب صورتی و نارنجی
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = fc/iResolution.y;
  float t = iTime*.008;
  vec3 top = vec3(.16,.22,.52), mid = vec3(.62,.45,.72), low = vec3(1.,.66,.52);
  vec3 c = mix(low, mid, smoothstep(0., .45, uv.y));
  c = mix(c, top, smoothstep(.4, 1., uv.y));
  for(float i=0.; i<3.; i++){
    vec2 q = p*vec2(1.2, 2.6) + vec2(t*(1. + i*.6) + i*3.7, i*1.3);
    float n = fbm(q*(1.1 + i*.25));
    float shape = n + (uv.y - .35 - i*.12)*1.2;
    float body = smoothstep(.62, .64, shape);
    float shade = smoothstep(.62, .7, fbm(q*1.1 + vec2(.06, .08)) + (uv.y - .35 - i*.12)*1.2);
    vec3 lit = mix(vec3(1.,.86,.8), vec3(1.,.95,.92), i/2.);
    vec3 dark = mix(vec3(.72,.52,.72), vec3(.55,.45,.75), i/2.);
    vec3 cl = mix(dark, lit, step(.5, shade));
    c = mix(c, cl, body*(.95 - i*.12));
  }
  vec2 g = fc/iResolution.y*120.; vec2 id = floor(g);
  c += step(.995, fract(sin(dot(id, vec2(12.9898,78.233)))*43758.5453))*smoothstep(.7, 1., uv.y)*.6;
  o = vec4(c*.82, 1.);
}
`;

export const SH_GIRIH = `// کاشی ایرانی: گره‌ی هشت‌پر با آبی اصفهانی و خط‌های طلایی، که خیلی آرام می‌درخشد
const float PI = 3.14159265;
float star(vec2 p, float r, float n, float m){
  float an = PI/n, en = PI/m;
  vec2 acs = vec2(cos(an), sin(an)), ecs = vec2(cos(en), sin(en));
  float bn = mod(atan(p.x, p.y), 2.*an) - an;
  p = length(p)*vec2(cos(bn), abs(sin(bn)));
  p -= r*acs; p += ecs*clamp(-dot(p, ecs), 0., r*acs.y/ecs.y);
  return length(p)*sign(p.x);
}
void mainImage(out vec4 o, in vec2 fc){
  float S = iResolution.y/3.4;
  vec2 p = fc/S;
  vec2 cell = floor(p), f = fract(p) - .5;
  float d = star(f, .36, 8., 3.2);
  float d2 = star(f - vec2(.5), .2, 4., 2.5);
  d2 = min(d2, star(f + vec2(.5), .2, 4., 2.5));
  d2 = min(d2, star(f - vec2(.5, -.5), .2, 4., 2.5));
  d2 = min(d2, star(f - vec2(-.5, .5), .2, 4., 2.5));
  float px = 1.5/S;
  vec3 deep = vec3(.03,.08,.16), lapis = vec3(.06,.22,.42), tur = vec3(.1,.5,.55), gold = vec3(.85,.68,.35);
  vec3 c = deep;
  c = mix(c, lapis, smoothstep(px, -px, d));
  c = mix(c, tur*.8, smoothstep(px, -px, d + .1));
  c = mix(c, vec3(.08,.16,.26), smoothstep(px, -px, d2));
  float lines = smoothstep(.012 + px, .012, abs(d)) + smoothstep(.01 + px, .01, abs(d2));
  float shine = .55 + .45*sin(iTime*.4 + (cell.x + cell.y)*.7);
  c = mix(c, gold*(.7 + .3*shine), clamp(lines, 0., 1.));
  vec2 q = (fc - .5*iResolution.xy)/iResolution.y;
  c *= .55 + .45*smoothstep(1.3, .2, length(q));
  o = vec4(c*.85, 1.);
}
`;

export const SH_LOFI_WINDOW = `// پنجره‌ی بارانی: شب، شهر محو پشت شیشه و قطره‌هایی که سر می‌خورند؛ حال‌وهوای لوفای
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  vec3 c = mix(vec3(.05,.05,.11), vec3(.12,.08,.16), uv.y);
  for(float i=0.; i<22.; i++){
    vec2 pos = vec2(h(vec2(i,1.))*1.9 - .95, h(vec2(i,2.))*.5 - .35);
    float r = .04 + .06*h(vec2(i,3.));
    vec3 hue = mix(vec3(1.,.6,.3), vec3(1.,.4,.6), h(vec2(i,4.)));
    hue = mix(hue, vec3(.4,.7,1.), step(.7, h(vec2(i,5.))));
    c += hue*smoothstep(r, r*.2, length(p - pos))*.18;
  }
  vec2 g = vec2(fc.x/iResolution.y*14., fc.y/iResolution.y*2.);
  float col = floor(g.x), sp = h(vec2(col, 1.));
  float y = fract(g.y + t*(.05 + .12*sp) + sp*7.);
  float drop = smoothstep(.04, .0, abs(fract(g.x) - .5) - .02)*smoothstep(.0, .02, y)*smoothstep(.12, .02, y)*step(.6, sp);
  c += vec3(.7,.75,.9)*drop*.35;
  vec2 dg = fc/iResolution.y*38.; vec2 di = floor(dg);
  float dd = length(fract(dg) - .5 - (vec2(h(di), h(di + 3.)) - .5)*.5);
  c += vec3(.5,.55,.7)*smoothstep(.12, .05, dd)*step(.86, h(di + 9.))*.25;
  float frameX = smoothstep(.012, .0, abs(uv.x - .5) - .006);
  float frameY = smoothstep(.012, .0, abs(uv.y - .52) - .006);
  float edge = 1. - smoothstep(.0, .04, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)));
  c = mix(c, vec3(.16,.1,.08), clamp(frameX + frameY + edge, 0., 1.));
  c += vec3(1.,.55,.25)*.06*smoothstep(.5, 0., uv.y);
  o = vec4(c, 1.);
}
`;

/** Minimal mountains in a developer palette (Nord, Gruvbox, Catppuccin). Colours are the themes' own hex values. */
const paletteHills = (name: string, sky: string, a: string, b: string, cc: string, d: string, sun: string) => `// ${name}: کوه‌های مینیمال با رنگ‌های تم ${name}
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h(vec2(i,0.)), h(vec2(i+1.,0.)), f); }
vec3 hx(float r, float g, float b){ return vec3(r, g, b)/255.; }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  float t = iTime*.01;
  vec3 c = ${sky};
  vec2 sp = (fc - vec2(.68, .66)*iResolution.xy)/iResolution.y;
  c = mix(c, ${sun}, smoothstep(.075, .072, length(sp)));
  vec3 L[4]; L[0] = ${a}; L[1] = ${b}; L[2] = ${cc}; L[3] = ${d};
  for(int i=0; i<4; i++){
    float fi = float(i);
    float x = uv.x*(2. + fi) + t*(1. + fi) + fi*7.3;
    float hgt = .62 - fi*.13 + (n1(x*1.4)*.6 + n1(x*3.1)*.25 - .4)*(.28 - fi*.03);
    c = mix(c, L[i], smoothstep(hgt + .002, hgt - .002, uv.y));
  }
  o = vec4(c, 1.);
}
`;
export const SH_NORD = paletteHills('Nord', 'mix(hx(76.,86.,106.), hx(46.,52.,64.), uv.y)', 'hx(94.,129.,172.)', 'hx(76.,86.,106.)', 'hx(67.,76.,94.)', 'hx(46.,52.,64.)', 'hx(236.,239.,244.)');
export const SH_GRUVBOX = paletteHills('Gruvbox', 'mix(hx(214.,93.,14.), hx(40.,40.,40.), smoothstep(.2, 1., uv.y))', 'hx(124.,111.,100.)', 'hx(80.,73.,69.)', 'hx(60.,56.,54.)', 'hx(29.,32.,33.)', 'hx(250.,189.,47.)');
export const SH_CATPPUCCIN = paletteHills('Catppuccin', 'mix(hx(245.,194.,231.)*.55, hx(30.,30.,46.), smoothstep(.15, 1., uv.y))', 'hx(180.,190.,254.)*.6', 'hx(137.,180.,250.)*.45', 'hx(88.,91.,112.)', 'hx(24.,24.,37.)', 'hx(249.,226.,175.)');

export const SH_HIGHLANDS = `// ارتفاعات مه‌آلود: تپه‌های سبز در مه، مثل کوهستان‌های اسکاتلند
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = fc/iResolution.y;
  float t = iTime*.006;
  vec3 c = mix(vec3(.62,.66,.64), vec3(.36,.42,.45), uv.y);
  for(float i=0.; i<5.; i++){
    float x = p.x*(1.2 + i*.5) + t*(1. + i) + i*5.1;
    float hgt = .7 - i*.12 + (fbm(vec2(x, i))*.8 - .4)*(.3 - i*.03);
    vec3 col = mix(vec3(.42,.5,.42), vec3(.12,.2,.14), i/4.);
    float a = smoothstep(hgt + .003, hgt - .003, uv.y);
    c = mix(c, col, a);
    float mist = fbm(vec2(p.x*1.5 + t*8. + i*3., uv.y*5. - i));
    c = mix(c, vec3(.72,.76,.74), smoothstep(.5, .85, mist)*.35*(1. - i/5.)*smoothstep(hgt + .05, hgt - .08, uv.y));
  }
  o = vec4(c*.82, 1.);
}
`;

export const SH_CYBER_CITY = `// شهر سایبرپانک: آسمان‌خراش‌های نئونی در شب بارانی
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  float asp = iResolution.x/iResolution.y;
  vec3 c = mix(vec3(.18,.03,.2), vec3(.02,.02,.06), uv.y);
  c += vec3(.5,.1,.5)*.25*exp(-uv.y*4.);
  for(float L=0.; L<3.; L++){
    float w = .035 + L*.02;
    float x = uv.x*asp/w + L*13. + iTime*.02*(L + 1.);
    float id = floor(x), fx = fract(x);
    float hgt = .25 + .45*h(vec2(id, L)) - L*.08;
    if(uv.y < hgt && fx > .08 && fx < .92){
      vec3 b = mix(vec3(.06,.03,.1), vec3(.01,.01,.03), L/2.);
      vec2 win = vec2(fx*6., uv.y*90.);
      float lit = step(.62, h(floor(win) + id*7.))*step(.3, fract(win.x))*step(.35, fract(win.y));
      vec3 wc = mix(vec3(1.,.3,.8), vec3(.2,.9,1.), step(.5, h(vec2(id, 9.))));
      b += wc*lit*(.5 - L*.12);
      float sign = step(abs(uv.y - hgt + .05), .012)*step(.7, h(vec2(id, 4.)))*step(.25, fx)*step(fx, .75);
      b += wc*sign*(.7 + .3*sin(iTime*3. + id));
      c = b;
    }
  }
  vec2 g = vec2(fc.x/iResolution.y*60., fc.y/iResolution.y*4. + iTime*3.);
  float r = step(.9, h(floor(g)))*smoothstep(.0, .3, fract(g.y))*smoothstep(.6, .3, fract(g.y))*smoothstep(.06, .0, abs(fract(g.x) - .5) - .02);
  c += vec3(.5,.6,.9)*r*.18;
  o = vec4(c, 1.);
}
`;

/** Variants of the Persian tile: a twelve-point star in Yazd's turquoise and terracotta, and a mosque-dome blue. */
export const SH_GIRIH_YAZD = SH_GIRIH.replace('// کاشی ایرانی: گره‌ی هشت‌پر با آبی اصفهانی و خط‌های طلایی، که خیلی آرام می‌درخشد', '// کاشی یزد: ستاره‌ی دوازده‌پر با فیروزه‌ای و آجری')
  .replace('float d = star(f, .36, 8., 3.2);', 'float d = star(f, .38, 12., 4.2);')
  .replace('vec3 deep = vec3(.03,.08,.16), lapis = vec3(.06,.22,.42), tur = vec3(.1,.5,.55), gold = vec3(.85,.68,.35);', 'vec3 deep = vec3(.16,.07,.04), lapis = vec3(.08,.32,.34), tur = vec3(.55,.25,.14), gold = vec3(.92,.82,.62);');
export const SH_SHAMSEH = `// شمسه: نقش خورشیدی طلایی وسط لاجورد، که خیلی آرام می‌چرخد
const float PI = 3.14159265;
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float r = length(p), a = atan(p.y, p.x) + iTime*.02;
  vec3 c = mix(vec3(.05,.12,.28), vec3(.02,.04,.1), smoothstep(0., .9, r));
  float petals = cos(a*16.)*.5 + .5, petals2 = cos(a*32. + PI)*.5 + .5;
  float ring1 = smoothstep(.004, 0., abs(r - (.22 + .03*petals)));
  float ring2 = smoothstep(.004, 0., abs(r - (.32 + .02*petals2)));
  float ring3 = smoothstep(.003, 0., abs(r - .42));
  float rays = smoothstep(.02, 0., abs(fract(a/(2.*PI)*32.) - .5)*r*6.)*step(.1, r)*step(r, .42);
  float core = smoothstep(.12, .0, r - .04*petals);
  vec3 gold = vec3(.9,.72,.38);
  c += gold*(ring1 + ring2*.8 + ring3*.6 + rays*.25);
  c = mix(c, vec3(.1,.45,.5), core*.6);
  c += gold*core*.25*(.7 + .3*sin(iTime*.5));
  vec2 q = fract(p*7.) - .5;
  c += gold*.06*smoothstep(.06, .0, abs(abs(q.x) + abs(q.y) - .35))*smoothstep(.42, .6, r);
  o = vec4(c*.85, 1.);
}
`;

/* ---------- objects people recognise themselves in (music, film) ----------
   Composition follows the KDE wallpaper guide: one subject, large shapes, calm top third,
   one or two main colours, medium-dark so Ora's cards stay readable. */
export const SH_PIANO = `// پیانو: کلیدها از نزدیک در نور گرم، و گاهی یک کلید خودش پایین می‌رود
float h1(float n){ return fract(sin(n)*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec3 c = mix(vec3(.05,.035,.03), vec3(.012,.01,.012), uv.y);
  for(float i=0.; i<12.; i++){
    vec2 bp = vec2(h1(i)*2.4 - 1.2, .15 + h1(i*1.7)*.4);
    float r = .04 + .06*h1(i*2.3);
    c += vec3(1.,.7,.4)*smoothstep(r, r*.3, length(p - bp))*.08;
  }
  // keyboard plane in perspective: rows recede to the top
  float horizon = .62;
  if(uv.y < horizon - .08){
    float z = (horizon - uv.y);
    float x = (uv.x - .5)/z*.22 + iTime*.004;
    float key = floor(x*7.);
    float fx = fract(x*7.);
    float frontEdge = smoothstep(.0, .006, uv.y - .02);
    float press = smoothstep(.98, 1., sin(iTime*1.3 + key*2.1)*.5 + .5) * step(.6, h1(key*3.1));
    vec3 white = vec3(.86,.83,.78)*(.55 + .45*smoothstep(.0, .5, z));
    white *= 1. - press*.25;
    vec3 kc = white*smoothstep(.0, .04, fx)*smoothstep(1., .96, fx) + vec3(.1,.08,.07)*(1. - smoothstep(.0, .04, fx)*smoothstep(1., .96, fx));
    float oct = mod(key, 7.);
    float hasBlack = step(.5, float(oct != 2. && oct != 6.));
    float blackZone = step(z, .3)*0. + step(.42, z);
    float black = hasBlack*step(abs(fx - 1.) - .0, .3)*0.;
    float bx = abs(fract(x*7. + .5) - .5);
    float isBlack = hasBlack*step(bx, .18)*step(z, .36);
    vec3 bk = vec3(.025,.02,.02) + vec3(.25,.2,.18)*smoothstep(.36, .1, z)*.15;
    kc = mix(kc, bk, isBlack);
    float light = (exp(-pow((uv.x - .62)*1.6, 2.))*.75 + .12)*smoothstep(.62, .2, z);
    c = kc*light*frontEdge + c*(1. - frontEdge);
  } else {
    float lid = smoothstep(horizon - .08, horizon - .07, uv.y)*smoothstep(horizon + .02, horizon, uv.y);
    c = mix(c, vec3(.04,.03,.03) + vec3(.35,.22,.12)*.25*exp(-pow((uv.x - .6)*2., 2.)), lid);
  }
  c *= smoothstep(1.5, .3, length(p*vec2(.8, 1.)));
  o = vec4(c, 1.);
}
`;

export const SH_VINYL = `// صفحه‌ی گرامافون: شیارهای صفحه از نزدیک، با برقی که دور آن می‌چرخد
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  vec2 ctr = vec2(.42*iResolution.x/iResolution.y, -.18);
  vec2 q = p - ctr;
  float r = length(q), a = atan(q.y, q.x);
  vec3 c = mix(vec3(.06,.03,.05), vec3(.015,.012,.02), length(p));
  float R = .78;
  if(r < R){
    float grooves = .5 + .5*sin(r*900. + h(vec2(floor(r*120.), 1.))*6.);
    float sheen = pow(abs(cos(a - iTime*.6*0. + 2.2 + .25*sin(r*12.))), 30.);
    float sheen2 = pow(abs(cos(a + .9)), 40.)*.6;
    c = vec3(.03,.03,.035) + vec3(.06)*grooves*.25;
    c += vec3(.9,.8,.7)*(sheen + sheen2)*.18*smoothstep(.2, .35, r);
    float rot = a + iTime*3.49; // 33⅓ rpm
    float label = smoothstep(.2, .195, r);
    vec3 lc = mix(vec3(.75,.2,.15), vec3(.9,.7,.3), step(.5, fract(rot/6.2832*2.)));
    lc *= .8 + .2*smoothstep(.0, .2, r);
    c = mix(c, lc*.75, label);
    c = mix(c, vec3(.02), smoothstep(.014, .01, r));
    c *= smoothstep(R, R - .004, r);
  }
  // tonearm
  vec2 pv = ctr + vec2(.62, .58);
  vec2 tip = ctr + vec2(.18, .5)*(.95 + .02*sin(iTime*.2));
  vec2 pa = p - pv, ba = tip - pv;
  float d = length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba), 0., 1.));
  c = mix(c, vec3(.55,.52,.5), smoothstep(.009, .006, d));
  c = mix(c, vec3(.35), smoothstep(.04, .036, length(p - pv)));
  c *= .9 + .1*smoothstep(1.4, .2, length(p));
  o = vec4(c, 1.);
}
`;

export const SH_CINEMA = `// سالن سینما: ردیف صندلی‌ها از پشت، و پرده‌ای که فیلم رویش پخش می‌شود
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 uv = fc/iResolution.xy;
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  vec3 c = vec3(.012,.01,.014);
  vec2 sc = vec2(0., .2);
  vec2 sd = abs(p - sc) - vec2(.62, .22);
  float screen = step(max(sd.x, sd.y), 0.);
  float scene = floor(t/7.);
  vec2 sp = (p - sc)/vec2(.62, .22);
  vec3 film = mix(vec3(.25,.35,.55), vec3(.85,.55,.35), fbm(sp*1.5 + scene*3.1 + t*.05));
  film = mix(film, vec3(.05), smoothstep(.55, .75, fbm(sp*2.3 - scene*1.7 + vec2(t*.08, 0.))));
  film *= .8 + .2*fbm(vec2(t*3., 0.));
  c = mix(c, film*.42, screen);
  float glow = exp(-max(max(sd.x, sd.y), 0.)*5.)*(1. - screen);
  c += film*glow*.18;
  c += vec3(.55,.5,.45)*.05*exp(-abs(p.y - .2)*3.)*(1. - screen)*smoothstep(.5, .2, p.y);
  for(float row=0.; row<4.; row++){
    float y = -.18 - row*.11;
    float w = .085 + row*.02;
    float x = p.x/w + row*.5;
    float seat = smoothstep(.42, .38, abs(fract(x) - .5));
    float top = y + .05 + .02*cos((fract(x) - .5)*3.14);
    float s = seat*step(p.y, top);
    vec3 sc3 = vec3(.32,.05,.06)*(.25 + .75*glow*0. + .3*exp(-abs(p.y - top)*30.));
    c = mix(c, sc3*(.5 + row*.12) + film*.03, s);
  }
  c += (fract(sin(dot(fc + floor(t*24.), vec2(12.9898,78.233)))*43758.5453) - .5)*.02;
  o = vec4(c, 1.);
}
`;

export const SH_FILMSTRIP = `// نوار فیلم: یک حلقه‌ی فیلم ۳۵ میلی‌متری که آرام از کنارت رد می‌شود
${NOISE}
void mainImage(out vec4 o, in vec2 fc){
  vec2 p = (fc - .5*iResolution.xy)/iResolution.y;
  float t = iTime;
  vec3 c = mix(vec3(.04,.03,.03), vec3(.01), length(p));
  float ang = -.28;
  mat2 R = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 q = R*(p - vec2(.1, -.12));
  float W = .2;
  if(abs(q.y) < W){
    vec3 strip = vec3(.05,.04,.035);
    float x = q.x*2.4 + t*.12;
    float fr = floor(x), fx = fract(x);
    float sprocket = step(abs(q.y), W)*step(W - .045, abs(q.y))*step(abs(fract(q.x*14. + t*.7) - .5), .22)*step(abs(abs(q.y) - (W - .022)), .011);
    vec2 fp = vec2(fx - .5, q.y/(W - .05)*.5);
    float inFrame = step(abs(fx - .5), .44)*step(abs(q.y), W - .055);
    vec3 img = mix(vec3(.75,.5,.3), vec3(.25,.35,.5), fbm(fp*2. + fr*7.3));
    img = mix(img, vec3(.08), smoothstep(.5, .7, fbm(fp*3. - fr*2.1)));
    img = mix(img, vec3(dot(img, vec3(.3,.59,.11))), step(.5, fract(fr*.37)));
    strip = mix(strip, img*.75, inFrame);
    strip = mix(strip, vec3(.7,.65,.6)*.6, sprocket);
    c = strip;
  }
  c += (fract(sin(dot(fc + floor(t*24.), vec2(12.9898,78.233)))*43758.5453) - .5)*.025;
  c *= smoothstep(1.5, .3, length(p));
  o = vec4(c, 1.);
}
`;
