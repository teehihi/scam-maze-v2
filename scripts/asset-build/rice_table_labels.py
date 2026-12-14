"""Draw original, fictional Vietnamese packaging; no photographs or logos imported."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random, sys, math

out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
fontroot=Path('/usr/share/fonts/truetype/dejavu')
def font(n,b=False):
    return ImageFont.truetype(str(fontroot/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),n)
def middle(d,x,y,t,f,fill):
    d.text((x,y),t,fill=fill,font=f,anchor='mm')
def motif(d,i,x,y):
    if i==1:
        for dx,dy in [(-20,3),(12,-6)]:
            d.polygon([(x+dx-25,y+dy+8),(x+dx-15,y+dy-5),(x+dx+9,y+dy-3),(x+dx+28,y+dy-15),
               (x+dx+16,y+dy+6),(x+dx-10,y+dy+17)],fill='#a32120')
            d.line([(x+dx-12,y+dy+9),(x+dx+8,y+dy+4)],fill='#e96549',width=3)
            d.line([(x+dx-23,y+dy+4),(x+dx-31,y+dy-3)],fill='#456449',width=5)
    elif i==0:
        d.arc((x-45,y-21,x+46,y+35),3,178,fill='#3c261b',width=5)
        d.ellipse((x-45,y-19,x+45,y+6),fill='#3e2417',outline='#b9844a',width=3)
        for dx,dy in [(-28,13),(27,13),(-5,8),(16,21)]:
            d.ellipse((x+dx-6,y+dy-3,x+dx+6,y+dy+4),fill='#c6984b',outline='#9a6940')
    else:
        for dx,dy in [(-14,-5),(15,13)]:
            d.ellipse((x+dx-22,y+dy-7,x+dx+17,y+dy+7),fill='#526f7c')
            d.polygon([(x+dx+13,y+dy),(x+dx+28,y+dy-8),(x+dx+27,y+dy+8)],fill='#46616b')
            d.ellipse((x+dx-17,y+dy-2,x+dx-13,y+dy+2),fill='#f4df9d')
for i,(title,sub,accent,light) in enumerate([
    ('TƯƠNG ĐEN','ĐẬM VỊ ĐẬU NÀNH','#53351d','#d9a645'),
    ('TƯƠNG ỚT','ỚT ĐỎ & TỎI','#9e2822','#e66940'),
    ('NƯỚC MẮM','ĐẬM VỊ CÁ CƠM','#253e56','#d6a65a')]):
    w,h=512,192;im=Image.new('RGB',(w,h),'#ead8b1');d=ImageDraw.Draw(im)
    d.rectangle((0,0,w,16),fill=accent);d.rectangle((0,153,w,191),fill=accent)
    d.line((0,20,w,20),fill=light,width=2);d.line((0,149,w,149),fill=light,width=2)
    d.rounded_rectangle((133,24,378,146),radius=10,outline=accent,width=3,fill='#f1dfb3')
    d.line((142,103,365,103),fill=light,width=2)
    d.rounded_rectangle((200,29,312,56),radius=6,fill=accent)
    middle(d,256,43,'BẾP NHÀ',font(16,True),'#fff3cf')
    middle(d,256,80,title,font(25,True),accent)
    middle(d,256,94,sub,font(9,True),accent)
    motif(d,i,256,121)
    middle(d,255,171,['240 g','230 g','250 ml'][i],font(19,True),'#fff1cc')
    d.rounded_rectangle((16,31,118,138),radius=5,outline=light,width=2)
    for j,t in enumerate(['GIA VỊ','DÙNG TẠI BÀN','Đậy nắp sau','khi sử dụng','BẢO QUẢN','NƠI KHÔ RÁO']):
        d.text((24,41+14*j),t,fill=accent,font=font(8 if j>1 else 10,j<2))
    d.rectangle((398,104,494,139),fill='#f3e3c3')
    rng=random.Random(i+11)
    for x in range(402,492,3):
        d.line((x,107,x,133),fill=accent,width=rng.choice([1,1,2]))
    for j,t in enumerate(['BẾP NHÀ','ĐỒ CHẤM','CHAI BÓP','LÔ: S06']):
        d.text((401,42+14*j),t,fill=accent,font=font(10,j==0))
    for _ in range(2200):
        x,y=rng.randrange(w),rng.randrange(h)
        old=im.getpixel((x,y));delta=rng.choice([-9,-4,3,7])
        im.putpixel((x,y),tuple(max(0,min(255,c+delta)) for c in old))
    im.save(out/f'rice_label_{i}.png',optimize=True)
