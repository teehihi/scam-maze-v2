"""Bake V6 vendor facial motion from the 38 actor recordings. Never synthesize voice.

Run python3 scripts/asset-build/rice_vendor_visemes.py [--check].
Each phrase: start/end in centiseconds enclosing manually assigned vowel
nuclei. Letter codes and 20ms energy alignment reuse the Tuấn viseme baker,
not his facial performance or body clips. Silence gets explicit rests.
"""
from hashlib import sha256
from pathlib import Path
import json
import re
import runpy
import sys

base = Path(__file__).resolve().parent
engine = runpy.run_path(str(base / 'tuan-visemes.py'))
game = base.parents[1] / 'apps/game'
output = game / 'src/features/testbus/openworld/simulation/riceVendorTracks.generated.ts'
words = dict((m[1],json.loads(m[2])) for m in re.finditer(
    r'"(m03\.s0[68]\.rice_vendor\.\d+)": (\{[^\n]+\}),',
    (game/'src/game/narrative/chapter1/mission03V6Lines.ts').read_text()))

# Each line is anchored to that take's own dialogue ID, not to its ordinal in the UI.
vi = {
'06.01':'4 Cơm21Ơm không40O em57Em ơi89ƠI 118|142 Cơm163Ơm sườn198sƯƠ 222|228 cơm238Ơm gà262A nè301E 326',
'06.02':'7 Ăn14A gì25I chưa36xƯƠ em65Em 88|113 Vô126vO ăn137A cơm158Ơm đi177tI 197',
'06.03':'1 Nay15AI chị26xI có37O 46|50 sườn73sƯƠ nướng122ƯƠ gà170A chiên202xIE 228|238 thịt247tIt kho269O trứng299xƯ 316|325 trứng334xƯ ốp348Om la364lA nè392E 410|439 Em448Em ăn459A gì482I 500',
'06.04':'7 Ăn17A đây33tƠI hả44A em63Em 96',
'06.05':'1 Ờ18Ơ 42|50 ngồi63OI đi86tI 106|139 Lấy150lƠI ly168lI trà184xA đá200tA uống220UO trước242xƯƠ đi264tI em275Em 293|323 Đợi339tƠI chị355xI xíu376sIU nha395A bé418mE 431',
'06.06':'7 Rồi27OI 67|87 cơm97Ơm của122UA em134Em đây159tƠI 187|211 Ăn220A đi239tI nghen268E 289',
'06.07':'5 Hết17Et cơm34Ơm thì56tI kêu84EU chị95xI lấy120lƠI thêm143tEm nha174A em204Em 225',
'06.08':'4 Ờ33Ơ 63|71 vậy88vƠI hả115A 146',
'08.01':'1 Ủa22UA 39|57 em66Em còn83O đây104tƠI nữa120ƯƠ hả136A 155|187 Người200ƯƠI ta211tA chưa228xƯƠ tới253tƠI à277A 287',
'08.02':'8 Em19Em ơi44ƠI 62|83 kiếm94IEm ai109AI mà120mA đứng137tƯ đây165tƠI nãy190AI giờ215Ơ vậy232vƠI 255',
'08.03':'11 Sao25sAO vậy55vƠI 73|109 Có119O chuyện133xUIE gì154I hả167A em185Em 201',
'08.04':'9 Ủa32UA 48|74 chuyển85xUIE nhiêu111IEU rồi133OI 159',
'08.05':'9 Trời31xƠI đất56tƠt 68|116 Em125Em coi141OI phòng161vO chưa191xƯƠ 208',
'08.06':'13 Chết24xEt rồi66OI 89|121 Bữa138mƯƠ trước162xƯƠ cũng189U có207O đứa222tƯƠ đứng236tƯ ngoài256OAI kia284IA đợi303tƠI coi329OI phòng351vO giống370O em386Em vậy413vƠI đó438tO 457',
'08.07':'11 Còn24O cái53AI 67|72 bill82mIl chuyển105xUIE tiền131tIE không175O 189|226 Giữ240Ư lại252lAI hết263Et đi281tI em309Em 330|364 Gọi378OI ngân396Ơ hàng411A thử441tƯ coi462OI người484ƯƠI ta510tA hỗ522O trợ542xƠ được557tƯƠ gì577I không619O 638',
'08.08':'7 Thôi37tOI 72|84 ngồi102OI xuống122sUO chút140xUt đi165tI 184|210 Bình223mI tĩnh247tI rồi270OI tính298tI 311',
'08.09':'8 Ủa23UA 50|73 phòng85vO ở102Ơ đâu116tƠU 137',
'08.10':'8 Vậy24vƠI hả51A 79|119 Chị130xI thấy148tƠI em159Em đứng173tƯ đây196tƠI lâu212lƠU lắm234lAm rồi261OI đó285tO 296|330 Thử344tƯ kiếm360IEm chỗ377xO khác399A coi417OI sao434sAO em456Em 472',
'08.11':'13 Ờ38Ơ 66|93 vậy109vƠI thôi132tOI 161|210 Có222O gì242I ngồi264OI đây284tƠI nghỉ306I chút327xUt cũng349U được366tƯƠ nha398A 428',
}
en = {
'06.01':'13 Hun26A gry50I dear79tIƠ 95|129 Pork140mO chop164xOm rice209AIs 235|246 chick259xI en270Ơ rice296AIs 333',
'06.02':'12 Have25Av you42U eat56It en74Ơ yet89IEt 107|134 Come145Am grab168Am a181Ơ plate201mlEIt 228',
'06.03':'7 We20UI have32Av grilled54Il pork92mO chops130xOms 165|169 fried181vAI chick210xI en237Ơ 258|263 braised276mEIs pork316mO with337UIt egg367E 385|393 and408E fried436vAI eggs454Es 496|517 What529UAt would540U you550U like571lAI 581',
'06.04':'7 Eat20It ing42I here66IƠ 91',
'06.05':'7 O21O kay49EI 66|75 have88Av a99Ơ seat126sIt 142|172 Help184Elm your200IO self219sElv to242tU some255sAm iced280AIst tea304tI 324|341 Ill354AIl be375mI right386AIt with397UIt you417U 436',
'06.06':'6 Here16IƠ you39U go64O 84|109 En117E joy144xOI your165IO meal201mIl 225',
'06.07':'9 Let29lEt me44mI know60O if71Iv you88U want110UAt more123mO rice155AIs 188',
'06.08':'7 Oh31O 53|58 o72O kay99EI 111',
'08.01':'1 Oh24O youre65IO still90stIl here120IƠ 142|175 They185tEI hav197Av ent210Ơt shown230xO up245Am yet264IEt 279',
'08.02':'11 Hey36EI dear78tIƠ who119U are131A you150U wait162UEI ing187I for205vO 230|244 Youve254Uv been270mI stand304stA ing316I here332IƠ for351vO a381EI ges412xIs 450',
'08.03':'8 Whats25UAts wrong71O 101|119 Some133sAm thing144tI hap176Am pen192mE 208',
'08.04':'1 Oh24O no69O 109|118 How137AU much164mAx did176tIt you189U send227sEt 252',
'08.05':'8 Good26Ut grief76Iv 124|141 Have155Av you168U seen179sI the190tƠ room221Um yet255IEt 283',
'08.06':'13 Oh33O dear83tIƠ 129|144 Some160sAm one173UA else185Els was200UAs wait219UEI ing230I out252AUt there267tE to285tU see299sI a310Ơ room326Um just343xAst like354lAI you374U the385tƠ oth403A er421Ơ day487tEI 527',
'08.07':'11 Have28Av you41U still55stIl got70Ot the88tƠ trans102tAs fer124vƠ re152I ceipt183sIt 201|254 Keep269Im eve298Ev ry317I thing337tI 360|387 Try395tAI call430O ing446I your457IO bank470mE and489E see510sI if521Iv they533tEI can554A help586Elm 606',
'08.08':'7 Here27IƠ sit80sIt down108tAU for119vO a139Ơ bit157mIt 185|217 Calm229Am down261tAU and278E then289tE fig308vI ure319UƠ out345AUt what368UAt to389tU do420tU 445',
'08.09':'4 Wheres37UEs the61tƠ room89Um 119',
'08.10':'5 Real24I ly46lI 66|101 Youve112Uv been134mI stand162stA ing173I here200IƠ a211Ơ long234lO time274tAIm 302|342 May358mEI be369mI try380tAI look395lU ing406I some432sAm where449UE else474Els dear514tIƠ 537',
'08.11':'11 Oh36O 70|90 all108Ol right130AIt 161|194 You208U can220A sit232sIt here243IƠ and263E rest291Est if302Iv you319U like347lAI 365',
}


def generate():
    result = ['// Generated by scripts/asset-build/rice_vendor_visemes.py',
              'import type { VisemeTrack } from "./visemeSampler";',
              'export const riceVendorTracks: Readonly<Record<string,VisemeTrack>> = {']
    for lang, anchors in [('vi',vi), ('en',en)]:
        assert len(words) == len(anchors) == 19
        for key, script in anchors.items():
            scene, index = key.split('.')
            voice_id = f'm03.s{scene}.rice_vendor.{index}'
            text = words[voice_id][lang]
            path = game/f'public/audio/mission03/{lang}/lines/{voice_id}.mp3'
            digest = sha256(path.read_bytes()+text.encode()).hexdigest()
            power, duration = engine['decode'](path)
            phrases = []
            for raw in script.split('|'):
                start, *tokens, end = raw.split()
                shapes = []
                for token in tokens:
                    part, at, shape = re.fullmatch(r'(\D+)(\d+)(\D+)',token).groups()
                    shapes.append(f'{part}:{int(at)*10}:{shape}')
                phrases.append((int(start)*10,int(end)*10,' '.join(shapes)))
            keys = engine['bake'](phrases,power,duration,text)
            result += [f'  "{lang}:{voice_id}": {{',
                       f'    sha256: "{digest}", durationMs: {duration},',
                       '    keys: ' + json.dumps(keys,ensure_ascii=False,separators=(',',':')) + ',',
                       '  },']
    return '\n'.join(result+['};',''])


if __name__ == '__main__':
    baked=generate()
    if '--check' in sys.argv:
        if output.read_text(encoding='utf-8') != baked:
            raise SystemExit('Review changed rice vendor takes and re-bake.')
    else:
        output.write_text(baked,encoding='utf-8')
