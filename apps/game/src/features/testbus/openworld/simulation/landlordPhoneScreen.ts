import * as T from "three";
import { drawLandlordCall, type LandlordCallPose } from "./landlordCall";

const WIDTH = 452, HEIGHT = 983;
const FEED_START = 122, FEED_END = 882, CYCLE = 1627;
const items = [
  { name: "Chợ Lớn mỗi ngày", color: "#764233", monogram: "CL", time: "23 phút · Bình Tây", image: "binh-tay.webp", initial: "142 lượt thích · 18 bình luận", lines: ["Sáng nay chợ đông từ sớm. Ai đi lấy hàng", "nhớ mang áo mưa, chiều dễ có mưa ngang."] },
  { name: "Nhà trọ khu Quận 10", color: "#366561", monogram: "QT", time: "1 giờ · Khu phố", image: "san-tro.webp", initial: "36 lượt thích · 9 bình luận", lines: ["Còn một phòng có cửa sổ, hẻm yên tĩnh.", "Hẹn xem buổi chiều, không cần cọc trước."] },
  { name: "Sài Gòn trong hẻm", color: "#445972", monogram: "SG", time: "2 giờ · Sài Gòn", image: "ba-thang-hai.webp", initial: "87 lượt thích · 11 bình luận", lines: ["Chiều ngang đường Ba Tháng Hai, phố đông ghê.", "Tầm tan làm thì đi bộ dễ hơn kiếm chỗ gửi xe."] },
  { name: "Tin khu phố", color: "#76565f", monogram: "TP", time: "3 giờ · Cộng đồng", image: "", initial: "19 lượt thích · 4 bình luận", lines: ["Chiều nay có thay đèn trong hẻm.", "Chừa lối cho xe thợ chạy vào nghen."] },
] as const;

export function createFeedGesture() {
  let previous: number | null = null, position = 18, velocity = 0;
  return {
    update(dt: number, coordinate: number | null, cancel = false) {
      if (cancel) { previous = null; velocity = 0; return position; }
      if (coordinate !== null) {
        if (previous !== null && dt > 0) {
          // The texture follows the measured contact position on the front glass.
          const moved = coordinate - previous;
          position += moved;
          velocity = T.MathUtils.lerp(velocity, T.MathUtils.clamp(moved / dt, -1350, 1350), .45);
        } else velocity = 0;
      } else {
        const damping = Math.exp(-12 * dt);
        position += velocity * (1 - damping) / 12;
        velocity = Math.abs(velocity * damping) < 3 ? 0 : velocity * damping;
      }
      previous = coordinate;
      position = Math.max(0, position);
      return position;
    },
  };
}

export interface PhoneGlass {
  front: number;
  minX: number; maxX: number; minY: number; maxY: number;
}

/** Preserve the original iPhone silhouette and rebuild only its planar UI UVs.
 * The handset mesh, bezel and approved finger-contact plane are unchanged. */
export function makePhoneDisplaySurface(oled: T.Mesh, glassZ: number) {
  const source = oled.geometry.getAttribute("position");
  const outline = new T.Box3(), v = new T.Vector3();
  const xyz = new Float32Array(source.count*3), uv = new Float32Array(source.count*2);
  for (let i=0;i<source.count;i++) {
    v.fromBufferAttribute(source,i).applyMatrix4(oled.matrixWorld);
    outline.expandByPoint(v);
    xyz[i*3] = v.x; xyz[i*3+1] = v.y; xyz[i*3+2] = glassZ+.00008;
  }
  const w=outline.max.x-outline.min.x, h=outline.max.y-outline.min.y;
  if(!(w>0&&h>0)) return;
  const center=outline.getCenter(new T.Vector3());
  for(let i=0;i<source.count;i++){
    uv[i*2]=T.MathUtils.clamp((xyz[i*3]-outline.min.x)/w,0,1);
    uv[i*2+1]=T.MathUtils.clamp((xyz[i*3+1]-outline.min.y)/h,0,1);
    xyz[i*3]-=center.x; xyz[i*3+1]-=center.y; xyz[i*3+2]-=glassZ;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.BufferAttribute(xyz,3));
  geometry.setAttribute("uv",new T.BufferAttribute(uv,2));
  if(oled.geometry.index) geometry.setIndex(oled.geometry.index.clone());
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  center.z=glassZ;
  return {geometry,center};
}

export function mountLandlordScreen(phone: T.Group, glass: PhoneGlass, oled: T.Mesh) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx: CanvasRenderingContext2D = context;
  const surface=makePhoneDisplaySurface(oled,glass.front);
  if(!surface) return;
  const images = items.map(item => {
    if (!item.image) return null;
    const img = new Image();
    img.src = import.meta.env.BASE_URL + "assets/saigon/maskbook/" + item.image;
    return img;
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const panel = new T.Mesh(surface.geometry,
    new T.MeshPhysicalMaterial({color: 0x171717, map: texture, emissive: 0xffffff, emissiveMap: texture,
      roughness: .21, metalness: 0, clearcoat: .55, clearcoatRoughness: .21, side: T.DoubleSide }));
  panel.name = "Tuan_Maskbook_OLED";
  panel.position.copy(surface.center);
  phone.add(panel);
  const gesture = createFeedGesture();
  const oledHalfHeight=surface.geometry.boundingBox!.max.y;
  // Centre the accept/end buttons under the approved raised-desk tap, in
  // native OLED coordinates rather than using the outer bezel dimensions.
  const callX = WIDTH * (.5 + (.013 - surface.center.x)/(2 * surface.geometry.boundingBox!.max.x));
  const callY = HEIGHT * (.5 - (-.016 - surface.center.y)/(2 * oledHalfHeight));
  let paintedAt = -Infinity, key = "", renderTime = 0;
  let liked = -1, wasTap = false, lastLike = -Infinity, paintedPosition = 18;
  const rowY=(i:number)=>176+417*i+(items[i].image?402:188);
  const visibleRow=(i:number)=>FEED_START+T.MathUtils.euclideanModulo(rowY(i)-Math.round(paintedPosition),CYCLE);

  const rect = (x:number,y:number,w:number,h:number,color:string) => {
    ctx.fillStyle = color; ctx.fillRect(x,y,w,h);
  };
  const round = (x:number,y:number,w:number,h:number,r:number,color:string) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
  };
  const label = (text:string,x:number,y:number,size:number,color="#19233a",bold=false) => {
    ctx.fillStyle = color; ctx.font = (bold?"700 ":"") + size + "px system-ui, sans-serif"; ctx.fillText(text,x,y);
  };
  const line = (points: number[], color: string, stroke = 2.5) => {
    ctx.strokeStyle = color; ctx.lineWidth = stroke; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.stroke();
  };
  const circle = (x:number,y:number,r:number,color:string) => {
    ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
  };

  function draw(position:number, clock:string) {
    ctx.clearRect(0,0,WIDTH,HEIGHT);
    ctx.save(); // The OG glass mesh now physically clips its four corners.
    rect(0,0,WIDTH,HEIGHT,"#fff");
    label(clock,37,37,22,"#16181e",true);
    round(165,14,122,34,17,"#07080a");
    for(let i=0;i<4;i++) round(340+i*5,34-i*3,3,4+i*3,1,"#16181e");
    ctx.strokeStyle="#16181e"; ctx.lineWidth=2;
    for (const r of [5,9]) {ctx.beginPath();ctx.arc(375,38,r,3.9,5.53);ctx.stroke();}
    circle(375,36,1.7,"#16181e");
    round(392,26,25,13,4,"#16181e"); round(395,29,18,7,1.5,"#fff"); rect(418,30,2,5,"#16181e");
    label("maskbook",21,90,42,"#184fa6",true);
    circle(368,79,19,"#edf2f9"); circle(415,79,19,"#edf2f9");
    ctx.strokeStyle="#202738";ctx.lineWidth=2.7;ctx.beginPath();ctx.arc(365,77,6,0,2*Math.PI);ctx.stroke();
    line([369,81,375,87],"#202738"); line([409,82,410,75,413,72,418,72,421,76,422,82,408,82],"#202738"); circle(417,86,1.3,"#202738");
    label("Bảng tin",23,113,17,"#184fa6",true); label("Đang theo dõi",137,113,17,"#566075");
    rect(23,117,66,3,"#2263ab");
    ctx.save();ctx.beginPath();ctx.rect(0,FEED_START,WIDTH,FEED_END - FEED_START);ctx.clip();
    const offset = T.MathUtils.euclideanModulo(Math.round(position), CYCLE);
    for(const origin of [FEED_START-offset, FEED_START-offset+CYCLE]){
      label("Tin của bạn bè",23,origin+33,19,"#172638",true);
      ["Tạo tin","Bình Tây","Phố mình","Cư dân"].forEach((name,i)=>{
        const x=19+i*108,y=origin+46;
        round(x,y,95,114,11,["#e1ebfc","#445765","#426850","#714d45"][i]);
        const pic=images[i-1];
        if(pic?.complete && pic.naturalWidth){
          ctx.save();ctx.beginPath();ctx.roundRect(x,y,95,114,11);ctx.clip();
          const factor=Math.max(95/pic.naturalWidth,114/pic.naturalHeight);
          ctx.drawImage(pic,x+(95-pic.naturalWidth*factor)/2,y+(114-pic.naturalHeight*factor)/2,pic.naturalWidth*factor,pic.naturalHeight*factor);
          rect(x,y+82,95,32,"#111a27b8");ctx.restore();
        }
        circle(x+21,y+21,12,i?"#255aa1":"#fff");
        label(i?name[0]:"+",x+15,y+26,15,i?"#fff":"#1a56a5",true);
        label(name,x+7,y+102,14,i?"#fff":"#173b70",true);
      });
      let top=origin+176;
      items.forEach((item,i)=>{
        rect(0,top,WIDTH,7,"#e8edf2"); const y=top+35;
        circle(38,y,21,item.color);label(item.monogram,28,y+5,12,"#fff",true);
        label(item.name,68,y-3,21,"#162033",true); label(item.time,68,y+18,14,"#596477"); label("···",404,y,25);
        item.lines.forEach((s,j)=>label(s,20,y+55+j*24,18));
        const img=images[i];
        if(img?.complete && img.naturalWidth){
          const dstY=y+94, h=208, factor=Math.max(WIDTH/img.naturalWidth,h/img.naturalHeight);
          ctx.save();ctx.beginPath();ctx.rect(0,dstY,WIDTH,h);ctx.clip();
          ctx.drawImage(img,(WIDTH-img.naturalWidth*factor)/2,dstY+(h-img.naturalHeight*factor)/2,img.naturalWidth*factor,img.naturalHeight*factor);ctx.restore();
        }
        const foot=y+(item.image?326:112);
        circle(27,foot-5,9,"#255eab");label("♥",22,foot-1,11,"#fff");
        label(liked === i ? item.initial.replace(/^\d+/, n=>String(Number(n)+1)) : item.initial,43,foot,14,"#465671");
        rect(20,foot+14,412,1,"#e2e7ee");
        label("Bình luận",23,foot+41,17,"#3c4c65"); label("Chia sẻ",170,foot+41,17,"#3c4c65");
        label(liked===i?"♥  Đã thích":"♡  Thích",300,foot+41,17,liked===i?"#1c57a6":"#3c4c65",liked===i);
        top += item.image ? 417 : 200;
      });
    }
    ctx.restore();
    rect(0,FEED_END,WIDTH,1,"#e2e7ee");
    const tabs=["Trang chủ","Bạn bè","Video","Thông báo","Menu"];
    tabs.forEach((tab,i)=>{
      const x=47+89*i, y=905, color=i===0?"#225ca8":"#526379";
      if(i===0) line([x-9,y+1,x,y-8,x+9,y+1,x+7,y+11,x-7,y+11,x-9,y+1],color);
      if(i===1){circle(x-4,y-2,4,color);circle(x+5,y,3,color);round(x-11,y+4,22,7,3,color);}
      if(i===2) line([x-9,y-5,x+9,y-5,x+9,y+10,x-9,y+10,x-9,y-5,x-2,y-1,x+4,y+2,x-2,y+5,x-2,y-1],color);
      if(i===3) line([x-8,y+8,x-5,y+2,x-4,y-4,x,y-7,x+4,y-4,x+5,y+2,x+8,y+8,x-8,y+8],color);
      if(i===4) for(const j of [-5,1,7]) line([x-8,y+j,x+8,y+j],color);
      ctx.textAlign="center"; label(tab,x,942,13,color,i===0);ctx.textAlign="start";
    });
    round(147,963,158,5,2.5,"#181a1c");
    ctx.restore();
    texture.needsUpdate=true;
  }

  draw(18, "14:00");
  return {
    likeTargetY(preferred:number, maxTravel:number){
      let target=NaN, best=maxTravel;
      const min=surface.center.y-oledHalfHeight;
      const max=surface.center.y+oledHalfHeight;
      for(let i=0;i<items.length;i++){
        const y=visibleRow(i);if(y>FEED_END-10)continue;
        const point=T.MathUtils.lerp(max,min,(y-5)/HEIGHT);
        if(Math.abs(point-preferred)<best){best=Math.abs(point-preferred);target=point;}
      }
      return Number.isFinite(target) ? target : undefined;
    },
    update(dt:number, distance:number, timeOfDay:number, night:number, contact:number|null, tap: { x: number; y: number }|null, cancel:boolean, call?:LandlordCallPose) {
      renderTime += dt;
      const visible = distance < 12;
      panel.material.emissiveIntensity = T.MathUtils.lerp(.82,.29,T.MathUtils.clamp(night,0,1));
      const pos=gesture.update(dt, contact===null || !visible ? null : contact*HEIGHT, cancel || !visible || !!call?.active);
      if (call?.active) {
        wasTap = false;
        const callKey = "call:" + call.phase + ":" + call.seconds + ":" + Math.round(call.touch * 4);
        if (visible && key !== callKey) {
          drawLandlordCall(ctx, call, callX, callY);
          key = callKey;
          texture.needsUpdate = true;
        }
        return;
      }
      if(tap && !wasTap && renderTime-lastLike>2 && visible && !cancel && tap.x>.64 && tap.x<.94){
        const y=HEIGHT*(1-tap.y), local=T.MathUtils.euclideanModulo(y-FEED_START+Math.round(pos),CYCLE);
        // Only genuine taps on the visible Like row change it.
        if(y>=FEED_START && y<FEED_END) for(let i=0;i<items.length;i++){
          const row=rowY(i);
          if(local>=row-29 && local<=row+9){liked=liked===i?-1:i;lastLike=renderTime;}
        }
      }
      wasTap = !!tap;
      const minute=T.MathUtils.euclideanModulo(Math.floor(timeOfDay*60+.00001),1440);
      const clock=String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
      const next=clock+"|"+Math.round(pos)+"|"+liked+"|"+images.reduce((n,i)=>n+Number(!!(i?.complete && i.naturalWidth)),0);
      if(visible && next!==key && renderTime-paintedAt>=(distance<2.5?1/30:1/6)){
        key=next;paintedAt=renderTime;paintedPosition=pos;draw(pos,clock);
      }
    },
  };
}
