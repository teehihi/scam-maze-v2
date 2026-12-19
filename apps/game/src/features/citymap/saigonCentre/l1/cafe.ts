import { Atelier, axis, Finish, glass, light, locate, paint, steel, veneer, type V3 } from '../atelier';
import { coffeeMachine } from '../b2Dining';
import type { Joinery } from '../casework';
import { rotated, type Item } from '../fit';
import { form } from '../forms';
import type { Bay } from '../geometry';
import { ring, turn } from './turned';

const brass=steel(0xb9935f,.245), bright=steel(0xdfb981,.195), nickel=steel(0xc4c0bc,.238);
const iron=steel(0x343437,.379);
const walnut=veneer(0x57392b), dark=veneer(0x3d2923), oak=veneer(0x94572e);
const cane=paint(0xc89e65,Finish.wood,.592), willow=paint(0xd7b77f,Finish.wood,.563);
const silk=paint(0xe6c597,Finish.fabric,.715,.04,.42);
const opal=light(0xffdfb3,1.761), shell=paint(0xeadfc9,Finish.marble,.198), pottery=paint(0xf1ede3,Finish.ceramic,.209);
const textile=paint(0xd7bf9c,Finish.fabric,.687), seam=paint(0x692e20,Finish.textile,.49);
const ceramic=paint(0x254648,Finish.ceramic,.296), leaf=paint(0x4f6535,Finish.leaf,.62);
const tea=paint(0x985933,Finish.enamel,.177), milk=paint(0xe4bd85,Finish.enamel,.413);
const b0=axis(0,0), tau=2*Math.PI;

function armchair(a:Atelier, colour:number) {
  // Bentwood horseshoe, woven back, tapered legs and a welted cushion.
  const arc=(f:number,y:number,r=.275):V3=>[Math.sin(f)*r,y,.022+Math.cos(f)*r*.87];
  for(const s of [-1,1])for(const t of [-1,1]){
    const top:V3=[s*.198,.417,t*.174],foot:V3=[s*.226,.014,t*.205];
    a.tube(foot,top,.014,dark,13,.026);
    a.tube([foot[0],.001,foot[2]],foot,.014,brass,13);
    a.tube([s*.215,.176,t*.191],[-s*.215,.176,t*.191],.008,dark,10);
    a.shade(b0,foot[0],.001,foot[2],.103,.107,.88);
  }
  form(a,b0,0,0,0,[[.377,.202,.194],[.399,.241,.233],[.42,.247,.24]],dark,44,.618);
  form(a,b0,0,0,0,[[.415,.236,.226],[.429,.248,.24],[.47,.245,.235],[.484,.222,.207],[.486,.202,.201]],
    colour?textile:seam,48,.673);
  form(a,b0,0,0,0,[[.456,.249,.24],[.46,.249,.24]],colour?seam:willow,44,.673,false);
  for(let k=0;k<48;k++){
    const f=(k-24)*.072, g=f+.072;
    for(const y of [.421,.713,.744])a.tube(arc(f,y),arc(g,y),y===.713?.006:.015,
      y===.713?brass:dark,9,y===.713?.006:.015,false);
    a.tube(arc(f,.435),arc(f,.712),.005,k%2?willow:cane,6);
    if(k%12===0)a.tube(arc(f,.419),arc(f,.747),.014,dark,10);
    for(let j=0;j<7;j++){
      const y=.453+.038*j;
      const r=k%2?.281:.269,s=k%2?.269:.281;
      a.tube(arc(f,y,r),arc(g,y,s),.0033,cane,6,.0033,false);
    }
  }
  a.tube(arc(1.728,.419),arc(1.728,.747),.014,dark,10);
  a.shade(b0,0,.003,0,.856,.806,.48);
}

function espresso(a:Atelier) {
  turn(a,[0,0,0],[[0,.001],[.047,.001],[.073,.009],[.076,.012],[.074,.014],[.058,.011],
    [.041,.006],[0,.006]],pottery);
  ring(a,[0,.0135,0],.073,.0014,.0007,bright);
  turn(a,[0,0,0],[[0,.006],[.027,.006],[.029,.012],[.034,.016],[.041,.03],[.045,.052],
    [.046,.074],[.045,.076],[.042,.075],[.041,.062],[.037,.047],[.022,.021],[0,.021]],pottery);
  ring(a,[0,.074,0],.045,.00155,.0012,brass);
  a.round(0,.061,0,.041,.002,tea,32);
  a.round(0,.0621,0,.036,.0006,milk,32);
  for(let t=0;t<5;t++){
    for(const side of [-1,1])a.oval(side*.008,.0625,-.019+t*.008,.012-.001*t,.00024,.0037,
      pottery,10,4,-side*.38);
  }
  const handle=(t:number):V3=>[.042+.026*Math.sin(t),.046-.019*Math.cos(t),0];
  for(let t=0;t<18;t++)a.tube(handle(t*Math.PI/18),handle((t+1)*Math.PI/18),.0042,pottery,9,.0042,false);
  a.tube([-.054,.017,-.046],[-.056,.021,.049],.0021,nickel,8);
  a.oval(-.054,.017,-.045,.009,.002,.016,nickel,14,6);
  a.shade(b0,0,.001,0,.19,.204,.62);
}

function buds(a:Atelier) {
  turn(a,[0,0,0],[[0,0],[.034,0],[.043,.014],[.052,.046],[.046,.091],[.025,.127],
    [.022,.155],[.026,.16],[.024,.165],[.021,.162],[.018,.152],[.017,.12]],ceramic);
  ring(a,[0,.16,0],.026,.0019,.0023,brass);
  for(let k=0;k<6;k++){
    const p:V3=[.052*Math.sin(k*2.39),.267+.035*Math.cos(k*1.5),.047*Math.cos(k*2.39)];
    a.tube([0,.128,0],p,.002,leaf,6);
    a.oval(p[0]*.83,p[1]-.048,p[2]*.79,.027,.007,.012,leaf,9,5,k*2.39);
    for(let t=0;t<7;t++){
      const f=t*tau/7;
      a.oval(p[0]+.01*Math.cos(f),p[1],p[2]+.01*Math.sin(f),.008,.012,.007,
        paint(k%2?0xf4dcb0:0xd88d64,Finish.fabric,.69),8,5,-f);
    }
  }
  a.shade(b0,0,.001,0,.207,.2,.59);
}

function table(c:Joinery,i:Item) {
  const {a,put}=c,{b}=i, y=c.y+.012;
  const p=(v:number)=>locate(b,0,y+v,0);
  turn(a,p(0),[[0,.01],[.254,.01],[.276,.019],[.277,.04],[.238,.059],[.133,.072],
    [.082,.136],[.064,.242],[.058,.56],[.088,.639],[.199,.695],[.241,.71],[0,.714]],iron,48);
  for(const [h,r] of [[.039,.276],[.108,.109],[.207,.071],[.59,.071],[.683,.184]])ring(a,p(h),r,.006,.007,bright);
  for(let j=0;j<24;j++) {
    const f=j*tau/24, x=.063*Math.cos(f), z=.063*Math.sin(f);
    a.tube(locate(b,x,y+.198,z),locate(b,x,y+.565,z),.0036,brass,6);
  }
  turn(a,p(0),[[0,.71],[.405,.71],[.427,.721],[.43,.74],[.426,.75],[.416,.754],[0,.754]],shell,64);
  ring(a,p(.727),.43,.0041,.009,brass,64);
  ring(a,p(.754),.387,.0018,.0007,brass,64);
  put('RuNam buds',buds,b,0,y+.754,0);
  for(let k=0;k<3;k++){
    const f=tau*k/3+(i.number%2?.332:-.29), x=Math.sin(f), z=Math.cos(f);
    put('RuNam coffee',espresso,b,.274*x,y+.754,.274*z,1,1,1,f);
    put('RuNam cane '+k%2,kit=>armchair(kit,k%2),b,.636*x,y,.636*z,1,1,1,f);
  }
}

function chandelier(a:Atelier){
  turn(a,[0,0,0],[[0,.069],[.029,.071],[.055,.128],[.061,.185],[.129,.219],
    [.133,.239],[.057,.264],[.043,.432],[.1,.489],[.087,.53],[.022,.54],[.021,1.51]],brass,40);
  for(const y of [.192,.478,.562])ring(a,[0,y,0],y===.192?.105:.09,.009,.014,bright);
  ring(a,[0,.23,0],.47,.012,.022,bright,64);
  for(let j=0;j<9;j++){
    const f=j*tau/9;
    const at=(r:number,h:number):V3=>[Math.cos(f)*r,h,Math.sin(f)*r];
    const path=[[.042,.402],[.126,.346],[.214,.29],[.332,.242],[.449,.219],[.566,.212],[.642,.244],[.684,.31],[.689,.36]];
    for(let i=1;i<path.length;i++)a.tube(at(path[i-1][0],path[i-1][1]),at(path[i][0],path[i][1]),.013,brass,10);
    for(let i=0;i<14;i++){
      const p=(t:number)=>at(.098+.589*t,.48+.047*t-.17*Math.sin(t*Math.PI));
      a.tube(p(i/14),p((i+1)/14),.0035,bright,6);
      a.oval(...p(i/14),.007,.009,.007,bright,7,4);
    }
    turn(a,at(.689,0),[[.016,.296],[.032,.33],[.064,.35],[.067,.372],[.04,.39],[.029,.477]],bright);
    turn(a,at(.689,0),[[.123,.454],[.123,.46],[.085,.636],[.084,.641]],silk,32);
    for(const [y,r] of [[.454,.123],[.641,.084]])ring(a,at(.689,y),r,.004,.005,brass,24);
    a.oval(...at(.689,.51),.048,.067,.048,opal,16,8);
    a.oval(...at(.47,.161),.023,.041,.023,glass(0xe8e2d1,.274),14,7);
  }
}

function canopy(c:Joinery,b:Bay) {
  const {a,put,soffit}=c, h=soffit-.309, w=b.width-.08, run=9.578;
  a.block(b,0,h+.082,run/2,w,.164,run,dark);
  for(let k=0;k<41;k++){
    const x=(k-20)*w/41;
    a.block(b,x,h-.019,run/2,w/41-.005,.039,run-.029,k%3?walnut:dark);
    if(k%4===0)a.block(b,x,h-.046,run/2,.012,.017,run-.064,brass);
  }
  for(const s of [-1,1]){
    const x=s*(w/2-.112);
    a.block(b,x,h-.072,run/2,.077,.073,run,walnut);
    a.block(b,x,h-.102,run/2,.089,.02,run,brass);
    a.block(b,s*3.368,h-.051,run/2,.058,.027,run-.218,opal);
    for(let k=0;k<6;k++){
      const z=.801+1.57*k;
      a.round(...locate(b,s*4.161,h-.155,z),.068,.218,brass,24);
      a.round(...locate(b,s*4.161,h-.266,z),.056,.006,opal,24);
    }
    a.block(b,0,h-.076,run*.5+s*(run/2-.046),w,.076,.092,brass);
  }
  const centre=4.13;
  for(const [r,m] of [[1.108,brass],[1.068,opal],[1.027,brass]] as const)
    ring(a,locate(b,0,h-.056,centre),r,.022,.036,m,80);
  put('RuNam chandelier',chandelier,b,0,h-1.524,centre);
  a.round(...locate(b,0,h-.072,centre),.173,.086,brass,48);
  for(const side of [-1,1]) {
    const x=side*1.936;
    a.rug(b,x,c.y+.018,4.19,.018,8.14,brass);
    for(let k=0;k<11;k++){
      const v=.24+.734*k;
      const p=rotated(b,x,v,.14,Math.PI/4);
      for(const [span,offset,tint] of [[.132,.019,brass],[.102,.02,dark]] as const)
        a.rug(p,0,c.y+offset,0,span,span,tint);
    }
  }
}

function tin(a:Atelier,c:Joinery,tone:number) {
  const glaze=paint([0x9c2e1a,0x274a43,0xbe7934,0x642e1f,0x293947][tone],Finish.enamel,.316,.132);
  turn(a,[0,0,0],[[0,.001],[.066,.001],[.07,.003],[.072,.007],[.072,.199],[.071,.204],[0,.206]],glaze,36);
  for(const y of [.006,.021,.033,.176,.19])ring(a,[0,y,0],.072,.0015,.0019,bright,26);
  for(let j=0;j<14;j++){
    const f=j*tau/14;
    for(const k of [-1,1]){
      const theta=f+k*.09,x=Math.sin(theta),z=-Math.cos(theta);
      const p=(h:number):V3=>[x*.0722,h,z*.0722];
      a.tube(p(.041),p(.067),.0042,j%2?brass:bright,6,.00071);
      a.tube(p(.166),p(.142),.0041,bright,6,.0006);
    }
  }
  turn(a,[0,0,0],[[.071,.194],[.074,.197],[.074,.214],[.073,.218],[.069,.22],
    [.061,.22],[.059,.218],[0,.218]],brass,36);
  turn(a,[0,0,0],[[0,.218],[.008,.218],[.008,.228],[.016,.233],[.017,.238],[.014,.241],
    [0,.243]],bright,20);
  a.tube([0,.102,-.059],[0,.102,-.0745],.044,brass,32);
  a.tube([0,.102,-.0745],[0,.102,-.075],.036,pottery,32);
  c.mill.print.suppliedSign(c.s.id,a,b0,0,.102,-.0754,.019);
  a.shade(b0,0,.001,0,.204,.204,.74);
}

function backBar(c:Joinery,i:Item) {
  const {a,y,put}=c,{b,depth:d}=i,w=b.width,n=5,pitch=(w-.068)/n,h=c.soffit-y-.41;
  const front=-d/2;
  a.block(b,0,y+.477,0,w-.027,.917,d-.087,walnut);
  a.block(b,0,y+.093,front+.041,w-.027,.147,.054,brass);
  a.block(b,0,y+.911,0,w-.012,.077,d-.027,shell);
  for(let k=0;k<=n;k++) {
    const x=(k-n/2)*pitch;
    a.block(b,x,y+(h+.947)/2,.164,.059,h-.947,.525,dark);
    a.block(b,x,y+(h+.947)/2,-.105,.028,h-.971,.013,brass);
  }
  for(let k=0;k<n;k++) {
    const p=rotated(b,(k+.5-n/2)*pitch,0,pitch-.062);
    const span=p.width;
    a.block(p,0,y+2.036,.365,span,2.167,.024,veneer(0x9e7150));
    for(const side of [-1,1]){
      a.block(p,side*(span*.5-.018),y+2.037,.339,.019,2.134,.031,opal);
      const x=side*span*.25;
      a.block(p,x,y+.52,front+.043,.483*span,.673,.041,dark);
      a.block(p,x,y+.75,front+.01,.199,.016,.042,brass);
    }
    for(let j=0;j<4;j++) {
      const z=y+1.527+j*.46;
      a.block(p,0,z-.028,.165,span,.054,.436,walnut);
      a.block(p,0,z-.026,-.054,span,.016,.009,brass);
      a.block(p,0,z-.06,.018,span-.037,.012,.038,opal);
      const count=(k+j)%3===0?3:4;
      for(let t=0;t<count;t++){
        const x=(t+.5-count/2)*(span-.063)/count,tone=(j+2*k+i.number)%5;
        const scale=(k+j)%2===0?1.28:1.044;
        if((t===3&&j%2===0)||(j===0&&k===2)){
          for(let q=0;q<4;q++){
            const width=.068+.012*(q%2);
            a.round(...locate(p,x,z+.01+q*.031,.119),width,.018,pottery,20,width*.85);
            a.round(...locate(p,x,z+.023+q*.031,.119),width*.86,.016,ceramic,20,width);
          }
        }else put('RuNam tin '+tone,kit=>tin(kit,c,tone),p,x,z,.127,1,scale,1);
      }
    }
    a.block(p,0,y+3.26,.154,span,.577,.521,dark);
    for(const sign of [-1,1]){
      a.block(p,sign*(span/2-.043),y+3.256,-.113,.014,.405,.026,brass);
      a.block(p,0,y+3.256+sign*.203,-.113,span-.067,.012,.026,brass);
      for(const side of [-1,1]){
        a.beam(locate(p,side*.113,y+3.256,-.124),locate(p,0,y+3.256+sign*.083,-.124),.009,.012,bright);
      }
    }
    for(let j=0;j<9;j++)a.block(p,(j-4)*span/9,y+(h+3.55)/2,-.022,
      span*.071,h-3.55,.163,j%2?dark:walnut);
    if(k===1||k===4)put('RuNam buds',buds,p,0,y+.951,.013,1.3,1.5,1.3);
  }
  if(i.number===0){
    const x=w*.5+.014;
    a.block(b,x,y+3.258,-.145,1.846,.612,.053,brass);
    a.block(b,x,y+3.258,-.171,1.817,.582,.018,dark);
    c.mill.print.suppliedSign(c.s.id,a,b,x,y+3.258,-.182,.551);
  }
}

function cake(a:Atelier,n:number) {
  const cocoa=paint(0x3e1911,Finish.enamel,.239), pastry=paint(0xce9155,Finish.fabric,.728);
  const jam=paint(0x9a1921,Finish.enamel,.18);
  turn(a,[0,0,0],[[0,0],[.065,0],[.074,.004],[.11,.014],[.12,.019],[.118,.022],[.081,.014],[0,.014]],pottery);
  ring(a,[0,.021,0],.118,.0016,.0008,bright);
  for(let j=0;j<4;j++) {
    const low=.014+j*.021, surface=j===3?[cocoa,jam,pottery][n]:j===1?pottery:n===0?cocoa:pastry;
    turn(a,[0,0,0],[[0,low],[.078,low],[.083,low+.002],[.083,low+.019],
      [.079,low+.021],[0,low+.021]],surface);
  }
  for(let j=0;j<11;j++){
    const f=j*tau/11,x=Math.cos(f)*.057,z=Math.sin(f)*.057;
    if(j%2===0)a.oval(x,.11,z,.013,.014,.013,n===0?cocoa:jam,12,6);
    else for(let t=0;t<5;t++)a.oval(x+.007*Math.sin(t*tau/5),.107,z+.007*Math.cos(t*tau/5),
      .008,.011,.008,pottery,7,4);
  }
  for(let k=0;k<3;k++)a.box(.013*(k-1),.115,.013*(k%2),.025,.035+k*.006,.003,k===1?milk:cocoa,k*.817);
  a.shade(b0,0,.0009,0,.225,.223,.621);
}

function service(c:Joinery,i:Item){
  const {a,y,put}=c,{b,depth:d}=i,w=b.width,top=y+1.044,z=-d/2;
  a.block(b,0,y+.093,.019,w-.212,.164,d-.114,iron);
  a.block(b,0,y+.174,.018,w-.124,.027,d-.051,brass);
  a.block(b,0,y+.561,.018,w-.089,.819,d-.081,dark);
  for(let j=0;j<109;j++){
    const x=(j-54)*(w-.214)/109;
    a.block(b,x,y+.562,z+.052,.051,.738,.039,j%3===0?walnut:dark);
    if(j%9===0)a.block(b,x,y+.561,z+.031,.012,.738,.008,brass);
  }
  for(let j=0;j<5;j++){
    const x=(j-2)*(w-.27)/5,span=(w-.43)/5;
    a.block(b,x,y+.559,z+.031,span,.635,.019,brass);
    a.block(b,x,y+.559,z+.022,span-.033,.61,.02,walnut);
    a.block(b,x,y+.559,z+.011,span-.071,.575,.011,oak);
    a.block(b,x,y+.559,z+.004,span-.103,.543,.014,dark);
    for(let j=-3;j<=3;j++){
      const u=x+j*.217;
      a.beam(locate(b,u-.082,y+.362,z-.003),locate(b,u+.082,y+.56,z-.003),.009,.012,brass);
      a.beam(locate(b,u+.082,y+.56,z-.003),locate(b,u-.082,y+.758,z-.003),.009,.012,brass);
    }
  }
  a.block(b,0,y+.928,z+.045,w-.109,.047,.064,opal);
  a.block(b,0,y+.966,0,w-.026,.019,d-.013,brass);
  a.block(b,0,top-.033,0,w,.073,d,shell);
  a.block(b,0,top-.022,z,w-.035,.006,.004,brass);
  put('RuNam espresso machine',kit=>coffeeMachine(kit,false),b,0,top+.004,.024,1.17,1.18,1.14,Math.PI);
  c.mill.print.suppliedSign(c.s.id,a,b,-.1,top+.168,-.228,.069);
  for(const x of [-3.98,3.98])put('RuNam buds',buds,b,x,top+.004,-.026,2.09,2.44,2.09);
  for(const sign of [-1,1]) {
    const p=rotated(b,sign*2.391,0,2.33);
    a.block(p,0,top+.061,0,2.33,.122,.681,walnut);
    a.block(p,0,top+.114,0,2.294,.016,.61,brass);
    for(const side of [-1,1]) {
      a.face(p,0,top+.376,side*.309,2.265,.521,glass(0xc3d8c8,.109));
      a.block(p,side*1.13,top+.376,0,.01,.521,.621,glass(0xb6c7c4,.12));
      a.block(p,0,top+.631,side*.309,2.274,.032,.031,brass);
      a.block(p,0,top+.616,side*.293,2.201,.008,.013,opal);
      for(const k of [-1,1])a.block(p,side*1.134,top+.37,k*.312,.018,.542,.018,brass);
    }
    a.rug(p,0,top+.641,0,2.27,.625,glass(0xe1ecdf,.146));
    for(let j=0;j<2;j++){
      const h=top+.126+j*.251;
      a.block(p,0,h-.005,0,2.25,.01,.571,j===0?shell:glass(0xbdcfcc,.304));
      for(let t=0;t<7;t++){
        const x=(t-3)*.303,tone=(t+j+i.number)%5;
        if(sign>0)put('RuNam tin '+tone,kit=>tin(kit,c,tone),p,x,h,.031,1.11,.866,1.11);
        else {
          const type=(t+j)%3;
          put('RuNam pastry '+type,kit=>cake(kit,type),p,x,h+.001,.027,.93,1,.93,t*.517);
          a.block(p,x,h+.014,-.174,.09,.028,.011,brass);
          c.mill.print.suppliedSign(c.s.id,a,p,x,h+.014,-.18,.021);
        }
      }
    }
  }
}

/** L1-23 uses the approved six fixture locations. Keep the service aisle
 * and the original sign asset. The distant proxy is unchanged. */
export function boutiqueCafe(c:Joinery,i:Item) {
  if(c.s.id!=='L1-23')return false;
  if(i.kind==='kitchen')backBar(c,i);
  else if(i.kind==='counter'){
    service(c,i);
    canopy(c,c.s.front);
  }else if(i.kind==='table')table(c,i);
  else return false;
  return true;
}
