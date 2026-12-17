// Dimensions and derivatives are in metres. Intersect the footprint of
// the pixel with the grout, so a long edge and a short edge have equal
// physical widths. Take derivatives before staggering alternate rows.
float jointCoverage(vec2 cell,vec2 size,vec2 footprint,float width){
  vec2 d=abs(fract(cell+.5)-.5)*size;
  vec2 halfPixel=.5*clamp(footprint,vec2(.00008),size);
  vec2 overlap=min(d+halfPixel,vec2(.5*width))-max(d-halfPixel,vec2(-.5*width));
  vec2 cover=clamp(overlap/(2.*halfPixel),0.,1.);
  return cover.x+cover.y-cover.x*cover.y;
}

// Neighbouring slabs come from the same warm quarry. Lines of sediment
// deform at several scales and end at a saw cut. Differentiate the smooth
// sampling frame, never the discontinuous offset of the chosen slab.
void dressedStone(vec2 metres,vec2 cell,vec2 size,bool marble,vec4 grain,
                  inout vec3 colour,inout float rough,inout vec2 micro){
  vec2 slab=floor(cell);
  float batch=rand2(slab+vec2(.67,2.31));
  float cut=rand2(slab+vec2(5.91,8.83));
  vec2 foot=fwidth(metres);
  float joint=jointCoverage(cell,size,foot,marble?.0026:.003);
  float bevel=jointCoverage(cell,size,foot,marble?.0042:.005)-joint;

  vec2 q=mat2(.918,-.397,.397,.918)*metres;
  q*=marble?vec2(.129,.33):vec2(.27,.84);
  vec2 offset=vec2(batch,cut);
  vec2 dx=dFdx(q),dy=dFdy(q);
  vec4 bed=textureGrad(uNoise,q+offset,dx,dy);
  vec2 flow=q+vec2(.055*(grain.r-.5),.124*(bed.r-.5))+.009*(bed.gb-.5);
  vec4 mineral=textureGrad(uNoise,flow*2.31+offset.yx,dx*2.31,dy*2.31);
  float visible=1.-smoothstep(.006,.049,max(foot.x,foot.y));
  float clouds=bed.r-.5;
  float dust=mineral.a-.5;
  float polish=.07*(batch-.5)+.11*clouds+.034*(mineral.r-.5);
  if(marble){
    float fault=clouds+.25*(mineral.r-.5)+.029*(cut-.5);
    float line=abs(fault);
    float feather=exp(-line*30.);
    float thread=exp(-line*163.)*visible;
    float vein=(.14*feather+.23*thread)*smoothstep(.24,.64,mineral.r);
    float calcite=.104*exp(-abs(fault-.019)*108.)*visible;
    colour*=vec3(.981,.972,.956)*(.971+.067*(cut-.5)+.22*clouds+calcite-vein);
    colour-=colour*vec3(.09,.047,.011)*feather;
    rough+=.054+polish+.087*vein;
  }else{
    // Honed limestone. Small pores collect in the softer bedding.
    float pits=smoothstep(.72,.947,mineral.a)*smoothstep(.31,.61,1.-bed.r);
    colour*=vec3(.89,.995,1.148)*(.95+.118*(cut-.5)+.276*clouds+.133*dust-.249*pits);
    rough=.367+polish+.132*pits;
  }
  colour*=1.-.54*joint-.12*bevel;
  rough=mix(rough,.82,joint)+.057*bevel;
  micro=mix(micro,bed.gb-.5,.54)*(.75+.45*joint);
}

#ifdef SC_DINING
// Two rotated scatter fields break up the rows of uniformly round dots
// across the restaurant threshold. Keep chips within their own cells.
vec3 terrazzoChip(vec2 q){
  vec2 cell=floor(q);
  float seed=rand2(cell+4.37);
  vec2 centre=.211+.578*vec2(rand2(cell-1.33),rand2(cell+8.84));
  vec2 delta=fract(q)-centre;
  float angle=rand2(cell+13.61)*6.283185;
  vec2 axis=vec2(cos(angle),sin(angle));
  vec2 r=mat2(axis,vec2(-axis.y,axis.x))*delta;
  float shape=max(abs(r.x),max(abs(r.y)*1.38,abs(dot(r,vec2(.79,-1.07))+.018)));
  float radius=.034+.117*seed;
  float aa=clamp(.48*length(fwidth(q)),.008,.18);
  float cover=(1.-smoothstep(radius-aa,radius+aa,shape))*smoothstep(.22,.36,seed);
  float hue=rand2(cell+34.3);
  vec3 chip=hue<.39?vec3(.158,.127,.11):hue<.72?vec3(.54,.48,.414):
            hue<.93?vec3(1.28,1.25,1.18):vec3(.223,.286,.322);
  return mix(mix(vec3(1.),chip,cover),vec3(.987),smoothstep(.052,.176,aa));
}
#endif

#ifdef SC_WEST_HALL
uniform vec4 uPorcelain;
#endif
#if defined(SC_DINING) || defined(SC_WEST_HALL)
#ifdef SC_DINING
// Half width, near and far limits in the bar's coordinate system.
uniform vec3 uOakBay;
#endif
bool timberBay(vec3 p){
  #ifdef SC_DINING
  vec2 b=barPoint(p);
  return abs(b.x)<uOakBay.x && b.y>uOakBay.y && b.y<uOakBay.z;
  #else
  vec2 book=bookPoint(p);
  vec2 china=(p.zx-uPorcelain.yx)*vec2(1.,-1.);
  return (book.y>.01&&inShop(book,uBooks))||inShop(china,uPorcelain)||
         inShop(loungePoint(p),uLounge)||inShop(p.xz-uBrew.xy,uBrew);
  #endif
}

// Metres across and along the grain. A tangential cut exposes nested
// arcs where the board approaches the centre of the log. Change the cut
// at each board end, not the sampling footprint or width of the reveal.
void sawnTimber(vec2 metres,bool boards,inout vec3 colour,inout float rough,inout vec2 micro){
  vec2 size=vec2(.165,1.72);
  vec2 foot=fwidth(metres);
  vec2 cell=metres/size;
  float strip=floor(cell.x);
  cell.y+=.382*strip+.148*rand2(vec2(1.,strip));
  vec2 id=floor(cell);
  vec2 seed=boards?vec2(rand2(id+.73),rand2(id-3.21)):vec2(.48,.317);
  vec2 local=boards?(fract(cell)-.5)*size:metres;
  vec2 dx=dFdx(metres),dy=dFdy(metres);
  vec2 scale=vec2(1.27,.116);
  vec4 fibre=textureGrad(uNoise,metres*scale+seed,dx*scale,dy*scale);
  // Saw near the heart or further out, with either end towards the door.
  // Let the centre drift independently of the shorter vessel texture.
  float cut=boards?rand2(id+13.381):.61;
  float slope=.041*(seed.x-.5);
  float bend=slope*local.y+.026*(fibre.r-.5);
  float crossCut=local.x+bend+.318*(seed.y-.5);
  float taper=(cut<.5?-.048:.048)*(.28+abs(cut-.5)*1.76);
  float heart=.051+.064*seed.x+taper*local.y;
  if(boards){
    vec2 drift=vec2(.497,.319);
    float lean=textureGrad(uNoise,metres*drift+seed.yx,dx*drift,dy*drift).r-.5;
    crossCut+=.033*lean;
    heart-=.024*lean;
  }
  float radius=max(.001,length(vec2(crossCut,heart)));
  float density=103.+seed.y*67.;
  float ring=radius*density+fibre.r*1.11;
  float width=density*(abs(crossCut)/radius*foot.x+.076*foot.y);
  // A different amount of dark latewood grows each year. Its peak
  // moves within the ring and fades into the mean below pixel scale.
  float year=rand2(vec2(floor(ring),seed.x+.94));
  float distanceToBand=abs(fract(ring)-.29-.421*year);
  float spread=.115+.167*year;
  float latewood=1.-smoothstep(.0,spread,distanceToBand);
  latewood=(latewood*(.33+.83*year)-.1595)*(1.-smoothstep(.142,.61,width));

  // Fine, elongated vessels follow the same drift as the broader bands.
  scale=vec2(3.57,.274);
  vec4 vessel=textureGrad(uNoise,(metres+vec2(bend,0.))*scale+seed.yx,dx*scale,dy*scale);
  float pore=smoothstep(.586,.92,vessel.a);
  float strength=.073+.073*cut;
  float tone=.47*(fibre.r-.5)+.35*(vessel.r-.5)-strength*latewood-.174*pore;
  if(boards){
    float joint=jointCoverage(cell,size,foot,.0014);
    float bevel=jointCoverage(cell,size,foot,.0036)-joint;
    colour*=mix(vec3(.855,.819,.78),vec3(1.132,1.153,1.208),seed.x);
    colour*=1.-.616*joint-.146*bevel;
    rough=mix(rough,.86,joint)+.055*bevel;
  }else{
    tone*=.71;
    rough=max(rough,.49);
  }
  colour*=1.+tone;
  rough+=.043*(seed.y-.5)-.164*tone+.072*pore;
  micro=vec2(.72*(vessel.g-.5)+.28*latewood,.14*micro.y);
}
#endif
