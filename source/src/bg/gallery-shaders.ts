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
