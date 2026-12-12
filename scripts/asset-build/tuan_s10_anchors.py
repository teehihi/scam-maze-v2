"""Scene 10, Tuấn • V6 homecoming. Read by tuan-visemes.py, not a TTS script.

Phrase boundaries and vowel nuclei in ms from the corresponding local MP3s.
Reviewed against 16 kHz spectrograms (5 ms hop), including the quiet syllables
in connected speech; occasional unstressed syllables share a vowel transition.
Visual pronunciation only, not forced alignment or linguistic annotation.
Do not transfer delivery or pauses between the two actors' language takes.
"""

TAKES = {
    "vi": [
        # He notices Alex coming in. Two separate pulses, not one long "Ủa".
        [(85, 395, "Ủa:220:UƠ"),
         (745, 1720, "nay:870:tAI về:1000:vE trễ:1215:xE vậy:1330:vƠI em:1470:Em")],
        [(175, 630, "Sao:300:sAU rồi:430:OI"),
         (900, 1820, "Kiếm:990:IEm được:1110:tƯƠ chỗ:1275:xO nào:1420:tAU chưa:1680:xƯƠ")],
        # The gaps after “Hả?” and “Cái gì?” are both real, quite different rests.
        [(65, 365, "Hả:255:A"), (655, 1000, "Cái:735:AI gì:875:sI"),
         (1340, 2010, "Hai:1545:AI triệu:1795:xIEU")],
        [(245, 1045, "Sao:455:sAU mà:600:mA mất:815:mƠt")],
        [(90, 680, "Trời:170:xƠI ơi:535:ƠI"),
         (975, 1840, "sao:1055:sAU không:1175:O nói:1310:tOI anh:1415:A trước:1685:xƯƠ")],
        [(140, 740, "Thôi:490:tOI"),
         (995, 3275, "tiền:1060:tIE mất:1290:mƠt rồi:1510:OI thì:1855:tI giờ:1990:sƠ coi:2195:OI "
                     "còn:2335:O làm:2480:lAm được:2660:tƯƠ gì:2845:sI không:3060:O"),
         (3690, 5670, "Giữ:3770:sƯ lại:3890:lAI tin:4070:tI nhắn:4235:tA với:4450:vƠI giấy:4555:sƠI "
                     "chuyển:4680:xUIE tiền:4860:tIE hết:5025:Et nha:5255:tA em:5405:Em")],
        [(70, 520, "À:310:A"),
         (900, 2460, "anh:1025:A có:1140:O thằng:1245:tA bạn:1435:mA cũng:1710:U có:1870:O dãy:1975:sAI trọ:2175:xO"),
         (2890, 4390, "Hình:2990:I như:3310:tƯ bên:3460:mE đó:3645:tO còn:3825:O phòng:3975:vO trống:4200:xO")],
        [(65, 935, "Để:180:tE anh:280:A hỏi:475:OI nó:640:tO cho:775:xO"),
         (1490, 3150, "Có:1585:O gì:1715:sI mai:1980:mAI mốt:2135:mOt em:2290:Em qua:2450:UA "
                     "coi:2655:OI trực:2810:xƯ tiếp:3030:tIEm"),
         (3615, 5780, "Chứ:3770:xƯ cứ:3965:Ư kiếm:4130:IEm trên:4305:xE mạng:4455:mA kiểu:4735:IEU "
                     "này:4860:tAI anh:5040:A cũng:5205:U lo:5520:lO")],
        [(90, 490, "Ừ:210:Ư"), (985, 1470, "Mà:1230:mA"),
         (1590, 3110, "giờ:1800:sƠ còn:1990:O tiền:2170:tIE ăn:2360:A uống:2550:UO không:2735:O đó:2895:tO")],
        [(75, 460, "Thôi:265:tOI"), (795, 1460, "lên:910:lE nghỉ:1110:I đi:1330:tI"),
         (1965, 3335, "Mai:2080:mAI còn:2285:O bài:2435:mAI vở:2665:vƠ nữa:2870:tƯƠ phải:3015:vAI không:3165:O")],
        # Avoided the deposit. Same destination, a different conversation.
        [(30, 570, "Ờ:235:Ơ"), (730, 1280, "vậy:870:vƠI thôi:1120:tOI"),
         (1450, 2030, "kiếm:1535:IEm chỗ:1695:xO khác:1880:A"),
         (2400, 3175, "Phòng:2505:vO thiếu:2795:tIEU gì:3000:sI")],
        [(125, 1580, "Để:355:tE anh:495:A hỏi:710:OI thằng:835:tA bạn:970:mA anh:1140:A thử:1395:tƯ"),
         (2050, 3450, "Nó:2175:tO cũng:2310:U có:2475:O mấy:2605:mƠI phòng:2805:vO cho:3020:xO thuê:3225:tUE"),
         (3960, 5870, "Hôm:4050:Om bữa:4195:mƯƠ nghe:4335:E nói:4530:tOI có:4740:O đứa:4995:tƯƠ "
                     "mới:5115:mƠI dọn:5285:sO đi:5465:tI")],
        [(50, 475, "Ừ:310:Ư"), (720, 1470, "có:820:O gì:945:sI anh:1040:A nhắn:1190:tA"),
         (1930, 2760, "Lên:2055:lE làm:2175:lAm bài:2335:mAI đi:2605:tI"),
         (2990, 3995, "mai:3180:mAI nộp:3350:tOm rồi:3485:OI còn:3615:O gì:3825:sI")],
    ],
    "en": [
        [(100, 515, "Oh:325:OU"),
         (755, 1955, "you're:940:O home:1140:OUm late:1390:lEIt to:1665:tƠ day:1765:tEI")],
        [(115, 950, "How:290:AU did:385:tIt it:490:It go:650:OU"),
         (1275, 2115, "Find:1390:vAI an:1580:E y:1660:I where:1780:UE yet:1950:Et")],
        [(190, 685, "Wh:335:U at:420:Ơt"),
         (1030, 2115, "Two:1235:tU mi:1660:mI llion:1880:lƠ")],
        [(90, 1450, "How:385:AU did:505:tIt that:700:tAt hap:950:Am pen:1175:mƠ")],
        [(45, 1305, "Oh:250:OU man:880:mA"),
         (1470, 2990, "Why:1710:UAI did:1815:tI n't:1910:tƠt you:2050:U tell:2290:tEl me:2465:mI first:2700:vƠs")],
        [(105, 580, "Well:345:UEl"),
         (625, 2120, "let's:805:lEs see:1050:sI what:1170:UƠt can:1345:Ơ still:1560:stIl be:1705:mI done:1840:tƠ"),
         (2460, 4980, "Keep:2570:Im all:2850:Ol the:2975:tƠ mes:3085:mE sa:3265:sI ges:3400:xIs and:3625:A "
                     "trans:3840:tAs fer:4095:vƠ re:4210:I ceipts:4385:sIms o:4675:OU kay:4845:EI")],
        [(115, 800, "Oh:255:OU"),
         (825, 3070, "I've:955:AIv got:1165:Ot a:1245:Ơ friend:1520:vE who:1770:U rents:1920:Es out:2155:AUt rooms:2360:Ums too:2760:tU"),
         (3420, 4800, "I:3505:AI think:3660:tI he's:3815:Is got:4000:Ot a:4080:Ơ va:4225:vEI can:4435:Ơ cy:4625:sI")],
        [(90, 835, "I'll:165:AIl ask:295:As him:630:Im"),
         (1170, 3245, "You:1270:U can:1415:Ơ go:1545:OU see:1780:sI the:1900:tƠ room:2030:Um in:2150:I "
                     "per:2410:mƠ son:2595:sƠ some:2775:sƠm time:3005:tAIm"),
         (3630, 5805, "I:3760:AI wor:3920:UƠ ry:4055:I a:4130:Ơ bout:4270:mAUt you:4455:U look:4595:lU ing:4745:I "
                     "on:4885:O line:5120:lAI like:5280:lAI this:5560:tIs")],
        [(135, 850, "Sure:385:xUƠ"),
         (1125, 3020, "Have:1230:Av you:1340:U still:1480:stIl got:1725:Ot e:1890:I nough:2070:tƠv "
                     "mo:2315:mƠ ney:2410:tI for:2575:vO food:2810:vUt")],
        [(145, 830, "All:255:Ol right:465:AIt"),
         (1045, 2180, "go:1165:OU up:1350:Ơm stairs:1520:stEs and:1710:A rest:1840:Es"),
         (2665, 4370, "You've:2770:Uv got:2940:Ot your:3070:O school:3345:sUl work:3495:UƠ "
                     "to:3680:tƠ mor:3850:mO row:3955:OU right:4165:AIt")],
        [(75, 550, "Right:225:AIt"),
         (710, 1785, "just:830:xƠs look:1045:lU some:1250:sƠm where:1385:UE else:1550:Els"),
         (2060, 3235, "There:2225:tE are:2380:A plen:2510:mlE ty:2740:tI of:2835:Ơv rooms:2965:Ums")],
        [(60, 1465, "Let:170:lEt me:315:mI ask:580:As my:805:mAI friend:1125:vE"),
         (1785, 3230, "He's:1905:Is got:2070:Ot a:2145:Ơ few:2355:vU rooms:2535:Ums for:2670:vO rent:2870:Et"),
         (3620, 5320, "I:3715:AI heard:3835:Ơt some:4065:sƠm one:4175:UƠ moved:4360:mUv out:4555:AUt "
                     "the:4815:tƠ o:4890:Ơ ther:5005:tƠ day:5130:tEI")],
        [(220, 715, "Sure:505:xUƠ"),
         (850, 1630, "I'll:970:AIl text:1135:tEs you:1435:U"),
         (2030, 3150, "Go:2145:OU work:2250:UƠ on:2420:O your:2575:O the:2760:tI sis:2955:sIs"),
         (3470, 4760, "It's:3555:Is due:3810:tU to:3970:tƠ mor:4090:mO row:4235:OU is:4355:Is n't:4425:tƠt it:4610:It")],
    ],
}
