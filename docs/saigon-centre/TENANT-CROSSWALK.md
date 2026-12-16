# Saigon Centre: actual references and game unit IDs

The game plan is interpretive, not a lease survey. Use the [operator’s floor viewer](https://shopping.saigoncentre.com.vn/vi/floorplan) and current brand listings for the real code. Use the [archived seven-level drawings](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) for circulation landmarks when the live map does not expose its geometry. Historical and current tenants can differ. The game ID, function and modelled outline come from `programme` and `floorPlan`, and do not change because a real unit has the same number. [QA](QA.md) and [References](REFERENCES.md) retain the storefront and fit-out sources.

## Floor-by-floor check, from B2 up

| Floor | Fitted records¹ | Real location or landmark | Game crosswalk and decision |
| --- | ---: | --- | --- |
| B2 | 43 | [Highlands Coffee, B2-15](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/highlands-coffee) sits beside BreadTalk B2-14 at the corner by the Zone A/escalator aisle on the archived map. [Branch photo](https://spacet.vn/blog/nguon-cam-hung/review-khong-gian-va-do-uong-highland-quan-1) shows a red illuminated header, warm timber and lit menus behind the counter. | **ĐÁ B2-30 → LOWLANDS COFFEE**, west-facing open café directly beside the LA MIE bakery, B2-29, on the central dining aisle. This is a bakery-and-café circulation analogue, not the same lease or opening shape. **B2-15 QUÊ stays a restaurant.** Existing BASKIN RABBITS, BEARD MAMA’S and CATINAT facades now appear in the index; no cold case or queue moved. |
| B1 | 40 | [Style by PNJ, historical B105-2](https://www.pnj.com.vn/blog/pnj-thong-bao-thoi-gian-hoat-dong-le-quoc-khanh-02-09-2023/), Takashimaya. The mall lists Beauty Box in real B1-09–11. | **Style by CNJ B1-11** is the game jewelry island near the department-store escalator, not the real Beauty Box lease. Name/index already agreed; no change. **XYZ GRANDSTEP B1-35** adapts the sport shoe displays on the public return without moving the entrance. |
| L1 | 46 | [Swarovski L1-128](https://www.acfc.com.vn/blog/he-thong-cua-hang-swarovski.html), in the archived department-store jewelry row alongside the Zone B escalator. The mall list places [Louis Vuitton L1-11/12/21](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/louis-vuitton), not the game bag bay. | **QUACKOVSKI L1-34** remains the narrow case row beside Zone B. **LOUIS VUITUOI L1-03**, COUCH L1-08, CARATIER L1-10, LONGJUMP L1-11, JO MELON L1-14, BOSSY L1-15, CHANELLÉ L1-20, HERMOOSE L1-32 and BEARBERRY L1-35 are the existing sign choices, not lease matches; their cases and circulation were not relocated. |
| L2 | 53 | [Starbucks L2-01](https://shopping.saigoncentre.com.vn/en/store-directory/starbucks), open café by an escalator landing. [PNJ L2-32/32A](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/pnj), in the inner jewelry cluster. The [Lacoste locator](https://www.lacoste.com/us/stores/vietnam/ho-chi-minh-city/ho-chi-minh-city-5282) gives real L02-11/12. | **STARDUCKS L2-32** stays a café, **CNJ L2-34** stays a separate enclosed jewelry shop near Zone A. LACROCS L2-17 and VERSNAKE L2-18 now appear in the index as their installed signs; no claim that either real footprint matches. |
| L3 | 51 | [adidas L3-07–10](https://shopping.saigoncentre.com.vn/en/store-directory) and [Nike L3-3B/04/05/06](https://shopping.saigoncentre.com.vn/en/store-directory/nike) occupy neighbouring Pasteur-side fronts in the archived diagram. [Fujifilm L3-K8](https://shopping.saigoncentre.com.vn/en/store-directory/fujifilm) is a kiosk. | ADISTRIDE L3-39 and NYKE L3-40 keep that adjacency. FUJIFRAME L3-50 remains the game camera island, LEAFY’S L3-44 a game denim bay and BASICS L3-38 a game sports bay, inspired by real [ASICS L4-08](https://shopping.saigoncentre.com.vn/en/store-directory/asics), not a floor or lease match. |
| L4 | 24 | The archived diagram shows Phương Nam L4-20 by the garden, Phúc Long at L4-21/22 and L4-35/36 by the Zone A garden approach, and UNIQLO in the large western clothing hall. [The current UNIQLO listing](https://shopping.saigoncentre.com.vn/en/store-directory/uniqlo) is the real-unit source, not proof of the game’s centre opening. | SAHARA L4-14 is the game bookstore and PHÚC LƯỜI L4-15/16 the two game tea spaces in the garden approach. **NẾP (UNICOOL) L4-10** identifies the one signed entrance of the NẾP hall; other portals and the garden are unchanged. |
| L5 | 27 | [07BEACH’s 2021 Sushi Hokkaido Sachi fit-out](https://07beach.com/sushi-hokkaido-sachi-hcmc/) names L5-17; the historical drawing shows L5-16/17 beside the escalator and atrium walk. | **TSUKI L5-14** remains its in-game restaurant adaptation. No L5 sign needed updating in this pass. Matching individual restaurant leases or redecorating them was not part of this change. |

¹ Counts include service records, not only tenant bays. The exported drawings show game IDs and installed display names, never real IDs as if they were modelled game spaces.

**Held, not assigned:** PASTA HERO (real [Basta Hiro L3-26](https://bastahiro.com.vn/en/location/) is an Italian restaurant; game L3-26 is children's retail; BÙI L3-01 is a possible compact adaptation, not an exact match). THE COFFEE MOUSE, T&N and ZAVRA do not have a verified corresponding Saigon Centre branch and bay. Leave all other unverified names and uses unchanged.

The public identity field is derived alongside the runtime fitted space; the SVG generator consumes it without changing the geometry or the internal names used by collision, staffing and legacy fit-out. To regenerate B2 through L5 from the game package:

```sh
SCAMMAZE_CENTRE_WRITE=1 pnpm exec vitest run src/features/citymap/saigonCentre/drawings.test.ts
pnpm exec vitest run src/features/citymap/saigonCentre/drawings.test.ts
```

## B2 branch-to-bay review, after the LOWLANDS corner revision

The earlier index sync only made 22 labels match existing signage. It did not normalize the real-world tenant mapping. For this second pass, keep actual references on the left and only write an in-game identity when location **and** function give a useful fit.

| Real reference and context | Game bay | Decision |
| --- | --- | --- |
| [Annam Gourmet B2-11](https://shopping.saigoncentre.com.vn/en/store-directory/annam-gourmet) + [Annam Café B2-12](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/annam-cafe); [the brand lists both together](https://shop.annam-gourmet.com/hcm-pmh/store-locator/hcm-taka/). The old map shows a large perimeter market paired with its café beside the Zone B approach; the [branch photo](https://vietcam-oh.com/blog/local/2025/03/05/IMG_20250302_170051927.jpg) shows the dark illuminated market header and dining at its edge. | VƯỜN NAM B2-01 + VƯỜN CAFÉ B2-02 | **ANNOM GOURMET + ANNOM CAFÉ.** Matched pair by function and shared perimeter grouping, not by side-of-street or lease survey. The game market has separate grocery racks and the café retains separate coffee/dining fixtures. |
| [Highlands B2-15](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/highlands-coffee) and [corner photo](https://guidebold.com/guide/highlands-coffee-saigon-centre-65-le-loi-quan-1-hcm/) | B2-30 LOWLANDS | Implemented corner fascia, dark underside, red original field sign and a low planter/rail. An analogue at existing B2-30, not B2-15 QUÊ. |
| BreadTalk B2-14 on the old plan, physically paired with Highlands beside the central escalator | LA MIE B2-29 | Installed **BreadBark** (B2-29) from approved artwork, retaining the bakery paired with LOWLANDS; not the real B2-14 lease. |
| [Gong Cha B2-02 current](https://shopping.saigoncentre.com.vn/en/store-directory/gong-cha-viet-nam), near Spicy Box and Boat Noodle in the directory; the older printed B2-02 was Mochi Sweets. [Branch photos](https://www.foody.vn/ho-chi-minh/gong-cha-tra-ca-phe-saigon-centre) show a tea frontage. | THẠCH B2-39 or SƯƠNG B2-07 | THẠCH is the stronger tea frontage candidate in the grouped dining return; SƯƠNG only matches Gong Cha’s older position beside Beard Papa’s. Neither is a proven modern footprint. Keep both unchanged until the current group can be pinned. |
| [Boat Noodle B2-03/04](https://shopping.saigoncentre.com.vn/en/store-directory), [B2 visitor photo](https://www.trip.com/moments/detail/ho-chi-minh-city-434-16044547/) | CAY B2-38; alternative THUYỀN B2-37 | Noodle use and perimeter circulation suggest both; their storefront direction does not uniquely identify the counterpart. No assignment. |
| [Spicy Box B2-01](https://shopping.saigoncentre.com.vn/en/store-directory/spicy-box), [branch fit-out gallery](https://www.lewuenc.com/products/spicy-box-saigon-center) | THƠM B2-40 | General dining on the same interpreted return is a candidate, but the real restaurant is Korean tteokbokki buffet and the open corner and buffet format are not established for THƠM. No assignment. |
| [Nihon Toki B2-K3](https://shopping.saigoncentre.com.vn/en/store-directory/nihon-toki), a ceramics shop; historical packaged-food shops on the other side of the atrium | MÈ B2-08 and GẤC B2-22 | Pantry islands are real game functions, but neither a ceramics shop nor current supplement stores are a justified match; only general historic kiosk/food-gift shape cues. No rename. |
| Archived food hall tea counters: TWG, Kouji Milk Tea and Fukujyuen, with distinct footprints and changing dates | NGỌT B2-09 | Tea island is real in game, but no unique current B2 tenant or branch photograph matches the island’s approach. Leave as is. |

All unresolved bays retain their existing runtime use, props and map names. Verify modern tenancy, branch photograph and approach separately; the historical Zone B–A alignment alone cannot map a game row one-to-one.

## B1 sports footwear

The [mall directory lists ABC-MART Grand Stage at B1-03](https://shopping.saigoncentre.com.vn/en/store-directory/abc-mart-grand-stage). The [operator's branch gallery](https://abc-mart.com.vn/en/pages/he-thong-cua-hang-abc-mart) shows a dark illuminated head, lime divider and repeated pale shoe bays. The archived floor plan puts the real anchor on the outer branch near the atrium and WC approach. Game **THẲNG B1-35** is the corresponding large sports-shoe bay at the public atrium return, chosen by function and approach, not a matching unit number or outline. The storefront and fittings now use the supplied **XYZ GRANDSTEP** artwork; **THẲNG** is retained as its furnishing seed. The rest of the B1 program is unchanged. Keep MẮT B1-27 as eyewear without a new store identity until a distinct landmark and branch photo establish it.

## L1 travel shop

The [operator lists TUMI at L1-02](https://shopping.saigoncentre.com.vn/en/store-directory/tumi). [The opening feature supplied by DAFC](https://vnexpress.net/sanh-dieu-khi-du-lich-dang-cap-trong-cong-viec-voi-tui-tumi-3454187.html) shows the Madison store's pale joinery, slim bronze-toned uprights, and bags displayed separately from travel cases. The published old plan puts the real brand in the perimeter fashion/bag row. In the game, **RIVAGE L1-18** is the existing luggage bay in the public perimeter row, chosen by use and approach; it is not an exact copy of real L1-02. Keep its sign and ID rather than introduce an unreviewed mark. The work is limited to the existing in-bay shelves and display units.

## L2 tea salon

[TWG's official Level 2 Takashimaya location](https://twgtea.com/en/locations/vietnam/twg-tea-at-takashimaya-vietnam-level-2) shows a tea salon/boutique with brass framing, tea tins, table service and a pastry counter. [Takashimaya’s event notice](https://takashimaya-vn.com/en/sweet-gift-for-you-2/) distinguishes this Level 2 salon from B2 tea retail. The game has one open tea salon on the Takashimaya row, **TRÀ VÀNG L2-08**, near the Zone B approach. This is a match by use and circulation rather than lease number or exact footprint. The fitted TRÀ VÀNG layout and internal seed stay; the approved public name is TEA WORTH GOLD.

## Verified locations for approved storefront batch 01

| Game bay | Approved public identity | Real source | Game condition kept |
| --- | --- | --- | --- |
| B2-29 LA MIE | BreadBark | [BreadTalk B2-14](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/breadtalk), paired with Highlands next to the escalator aisle on the historical map. | Bakery opens toward the shared dining return beside LOWLANDS; same walls and cases. |
| L3-41 ĐỒI | MIYUMI | [Miyama L3-01](https://shopping.saigoncentre.com.vn/en/store-directory/miyama-modern-tokyo-restaurant-cafe), Tokyo-style café at the Lê Lợi–Pasteur corner. | Corner café on the Pasteur run by game NYKE; retains the existing approach and window-facing fit. This is not PASTA HERO. |
| L5-03 GÀ | POULOL | [Poulet L5-11](https://shopping.saigoncentre.com.vn/en/store-directory/poulet), French-style roast-chicken bistro adjacent to L'Usine. | Existing grill on the slanted dining street; retains all dining tables and its entrance. |
| L5-04 XƯỞNG | L'USINETTE | [L'Usine L5-10](https://shopping.saigoncentre.com.vn/en/store-directory/lusine), lifestyle café next to Poulet. | Existing café neighbour; no move or new fit-out. |

All four original PNGs come from [the project approval](https://app.slack.com/archives/C0CRTBFTXMM/p1797348731717389). Do not infer exact lease boundaries from the game numbers. Reviewed against baseline 34db476; each ID appears once.

## Verified locations for approved storefront batch 02

The first five form the Pasteur-side L2 fashion and footwear sequence from the existing Starbucks-inspired café, matching use and order on the archived drawing instead of matching lease numbers. The L4 electronics and home-gift pair opens toward the outer atrium return by the public WC. KENZOO occupies the existing corner fashion bay beside RIVAGE. In the game, RuNằm keeps the open café at the atrium end; the real RuNam ground-floor branch is confirmed by the operator and real L1-7B is taken from the archived plan. No exact boundary claims.

| Game bay | Approved name | Real reference |
| --- | --- | --- |
| L2-31 VŨ | CALVIN CLYNE | [Calvin Klein, L2-02/03](https://shopping.saigoncentre.com.vn/en/store-directory/calvin-klein) |
| L2-30 ĐƯỜNG | ARMANNO EXCHANGE | [Armani Exchange, L2-04](https://shopping.saigoncentre.com.vn/en/store-directory/armani-exchange) |
| L2-29 TÂY | PEDRÉ | [Pedro, L2-05](https://shopping.saigoncentre.com.vn/en/store-directory/pedro) |
| L2-28 ÉLAN | ALDU | [ALDO, L2-06](https://shopping.saigoncentre.com.vn/en/store-directory/aldo) |
| L2-27 BẮC | TOMMY HILLFIGURE | [Tommy Hilfiger, L2-07](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/tommy-hilfiger) |
| L4-18 GÓC RỘNG | DJY | [DJI, L4-10/11](https://shopping.saigoncentre.com.vn/vi/dang-dien-ra/bung-no-chuoi-hoat-dong-khai-truong-dji-ars-saigon-centre-05072026) |
| L4-19 NHỎ | MINIGÜD | [Minigood, L4-09](https://shopping.saigoncentre.com.vn/en/store-directory/minigood) |
| L1-17 CÔTE | KENZOO | [Kenzo, L1-01](https://tamsonvn.com/kenzo/) |
| L1-23 NẮNG | RuNằm | [RuNam Boutique, L1-7B (archived)](https://caferunam.com/vi/he-thong) |

Nine original PNGs from [the approved Slack package](https://app.slack.com/archives/C0CRTBFTXMM/p1797349174991199). NHỊP and previous signs remain untouched.

## Verified locations for approved storefront batch 03

| Game bay | Approved name | Real reference and game anchor |
| --- | --- | --- |
| B1-27 MẮT | OWNDAZE | [OWNDAYS, B1-07](https://shopping.saigoncentre.com.vn/en/store-directory/owndays); Real B1-07 eyewear and the B1 service approach; reuse the glass corner and return wall. |
| L2-39 MÙA | CHARLES & NEAT | [Charles & Keith, L2-23](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/charles-keith); Opposite the fashion/shoes row in the same passage; same shoe use. |
| L2-41 RUBAN | LYNX | [LYN, L2-25](https://shopping.saigoncentre.com.vn/en/store-directory/lyn); The return toward Zone A beside the distinct fashion bay; preserve bag-shop use. |
| L5-02 LÁ CHANH | RẮC THÁI | [RAK Thai, L5-12](https://shopping.saigoncentre.com.vn/en/store-directory/rak-thai); The existing dining room next to the chicken restaurant on the slanted arcade; analogue to the adjacent real Thai venue. |

All four source rasters from [the approved project package](https://app.slack.com/archives/C0CRTBFTXMM/p1797349773907279). LỤC L5-01 stays unchanged: the directory lists [Crystal Jade](https://shopping.saigoncentre.com.vn/en/store-directory/crystal-jade) and [Long Jing](https://shopping.saigoncentre.com.vn/en/store-directory/longjing-restaurant) at the same L5-13, and their historical/current occupancy differs. LỐI L2-40 was held in batch 03; batch 11 resolves it through the current Weekend Max Mara tenant listing and does not reuse Pinko.

## Verified batch 04 storefronts on B2

MẠCH is the bakery on the Food Maison run before Zone A, not an island. BÒ ĐỎ is the wide grill on the pantry-side return. Leave CHẢ B2-31 because the game dining room does not have a fast-food service counter. The original batch held ĐẬU B2-19; see the later gelato fit-out below for the new branch evidence and counter design.

| Game bay | Approved public name | Official branch reference |
| --- | --- | --- |
| B2-36 BÒ ĐỎ | MEAT & MATE | [Meat & Meet, B2-08/09/10](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/meat-meet) |
| B2-18 MẠCH | YUMAZAKI | [Yamazaki, Takashimaya B2](https://takashimaya-vn.com/en/happy-takashimaya-10th-anniversary/) |

[Approved source PNGs](https://app.slack.com/archives/C0CRTBFTXMM/p1797350206625669). Function and approach were compared; real lease numbers are not game codes.

## Verified batch 04 storefronts on L3

In the inner-atrium row opposite the adidas-side frontage, a wider fashion shop precedes a smaller sports store before the restroom bend in the archived layout. Keep the adjacent already approved ADISTRIDE and other sports shops unchanged.

| Game bay | Approved public name | Official branch reference |
| --- | --- | --- |
| L3-36 MỊN | GIORDANOVA LADIES | [Giordano Ladies, L3-33/34/35](https://shopping.saigoncentre.com.vn/vi/thuong-hieu) |
| L3-37 SỌC | FIVA | [FILA, L3-36](https://shopping.saigoncentre.com.vn/en/store-directory/fila) |

[Approved source PNGs](https://app.slack.com/archives/C0CRTBFTXMM/p1797350206625669). Function and approach were compared; real lease numbers are not game codes.

## Verified batch 04 storefronts on L5

At the Pasteur-side return, the wider grilling venue comes before the smaller grill at the restroom corner. The two game façades keep that order and their existing doors. Keep NHÂN SÂM: its tea use is not the same as the health food kiosk.

| Game bay | Approved public name | Official branch reference |
| --- | --- | --- |
| L5-25 SUMI | GYU SIZZLE | [Gyu Shige Yakiniku, L5-02/03](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/gyu-shige-nguu-phon) |
| L5-26 TIÊU | PEPPER PUNCH | [Pepper Lunch, L5-04](https://shopping.saigoncentre.com.vn/en/store-directory/pepper-lunch-vietnam) |

[Approved source PNGs](https://app.slack.com/archives/C0CRTBFTXMM/p1797350206625669). Function and approach were compared; real lease numbers are not game codes.


### Approved art batch 05 / B1 and B2

| Game bay | Game identity | Branch reference | Fit basis |
| --- | --- | --- | --- |
| B2-17 | GẠO → CƠM TẤM MỘT DĨA | [Cơm Tấm Mộc (Takashimaya B2/B215)](https://takashimaya-vn.com/ngay-hoi-thanh-vien-giam-them-10-tren-tong-hoa-don-2/) | Game counterpart matched by use and approach, not assumed from unit number. |
| B2-27 | CA CAO → MAROO STATION | [Marou Station (Takashimaya Food Maison B2)](https://maisonmarou.com/vi/pages/stores) | Game counterpart matched by use and approach, not assumed from unit number. |
| B1-12 | LAVANDE → YVES ROCHEUX | [Yves Rocher (Takashimaya B1)](https://yvesrocher.vn/vn/dia-chi-cua-hang) | Game counterpart matched by use and approach, not assumed from unit number. |
| B1-13 | ÉAU → CÔ SÀI THÀNH | [Takashimaya floor map](https://takashimaya-vn.com/floor-map-vie/), [Miss Saigon heritage and perfume range](https://misssaigon.com.vn/pages/ve-hoarient-nuoc-hoa-miss-saigon-miss-vietnam) | The B1 beauty/jewellery perfume concession inspires the existing ÉAU perfume island. Match by merchandise and beauty-cluster adjacency, not by equal unit numbers or claimed lease shape. |

MAROO STATION is a counter-face treatment; it receives no new hanging fascia. Yves Rocheux reuses the two-sided island fascia. XYZ GRANDSTEP predates the sprint and is untouched.


### Approved art batch 06 / L4

Game HỘP L4-13 → PLOP MART on the existing enclosed toy-shop fascia next to SAHARA. [POP MART Saigon Centre L4-19A](https://www.popmart.com/vi-VN/store-list), verified against the [opening notice](https://shopping.saigoncentre.com.vn/en/happening/pop-mart-new-open-at-saigon-centre-from-12102024) and neighboring [Phương Nam bookstore L4-20](https://shopping.saigoncentre.com.vn/en/store-directory/phuong-nam-bookstore). Function and adjacency align; the surveyed lease is not claimed. The shallower BÔNG L4-17 kiosk is unchanged.


### Approved art batch 07 / L2

Game LÒ XO L2-26 → SOLE HAAN, a shoe storefront next to TOMMY HILLFIGURE L2-27 on the Pasteur-side row. [Cole Haan's Saigon Centre locator](https://colehaanvietnam.vn/pages/he-thong-cua-hang) shows L2-08 next to the [mall's Tommy Hilfiger L2-07](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/tommy-hilfiger). The match follows function and the existing storefront adjacency, not the fictional unit number. Preserve doors, shelves, SÁNG, and the neighboring brand. No separate ECCO or GEOX assignment.


- Batch 08: L4-12 NHÀ → QHOMIE. [Qhome (L4-19B)](https://shopping.saigoncentre.com.vn/en/store-directory/qhome). Homewares bay immediately beside PLOP MART, matching the retail pair L4-19B/L4-19A in the real mall. Same merchandise and game aisles.


- Batch 08: L5-17 MÂY HỒNG → the 351F. [THE 350F (L5-K4)](https://shopping.saigoncentre.com.vn/en/store-directory/the-350f). Open pastry counter by the upper escalator landing. Use the existing order-counter plate for the approved mark; preserve its neighboring service plate and use a bakery category label on the overhead fascia.


- Batch 08: L1-02 ESTELLE → Christian Louboots. [Christian Louboutin (L1-13/13A)](https://shopping.saigoncentre.com.vn/en/store-directory/christian-louboutin). Shoe boutique of similar size adjacent to LOUIS VUITUOI and CHÉRIE, preserving the existing storefront proportions.


- Batch 08: L1-01 CHÉRIE → Chloué. [Chloé (L1-14)](https://www.dafc.com.vn/vi/chloe-bonjour-vietnam/). Fashion store following Christian Louboots/ESTELLE in the existing luxury row, matching the real adjacency with Louboutin, Chloé and Louis Vuitton.

- Batch 09: L5-11 KHÓI → GOGÌ HOUSE. [GoGi House (L5-08C)](https://shopping.saigoncentre.com.vn/en/store-directory/gogi-house), and the [Golden Gate branch list](https://uat-offer.ggg.com.vn/linhne/) separates adjacent L5-08C/L5-08D. Match uses the same charcoal-grill/hot-pot sequence and corridor approach. The fictional room numbering and kitchen layout are unchanged.

- Batch 09: L5-12 LẨU → MANWOW. [Manwah (L5-08D)](https://shopping.saigoncentre.com.vn/en/store-directory/manwah-taiwanese-hot-pot), and the [Golden Gate branch list](https://uat-offer.ggg.com.vn/linhne/) separates adjacent L5-08C/L5-08D. Match uses the same charcoal-grill/hot-pot sequence and corridor approach. The fictional room numbering and kitchen layout are unchanged.


### Approved art batch 10

| Game bay | Original internal name | Public identity | Real reference |
| --- | --- | --- | --- |
| L2-02 | OLIVE | majou | [Maje (L2-19)](https://shopping.saigoncentre.com.vn/en/store-directory/maje) |
| L2-03 | JARDIN | SANDRAW | [Sandro (L2-18)](https://eu.sandro-paris.com/en/boutique?storeID=0480) |
| L2-05 | Ô CỬA | LABEL LAG | [Label Lab (L2-17)](https://shopping.saigoncentre.com.vn/en/store-directory/label-lab) |
| L2-22 | CHÂN | GEOZ | [Geox (L2-10)](https://shopping.saigoncentre.com.vn/en/store-directory/geox) |
| L2-33 | DIỆP | SJG | [SJC (L2-33A/33B)](https://shopping.saigoncentre.com.vn/en/store-directory/sjc) |

The display identity does not change the shop dimensions, fixture seed or circulation. These are matched analogues, not the real lease identifiers.


### Approved art batch 11

| Game bay | Original internal name | Public identity | Real reference |
| --- | --- | --- | --- |
| B1-29 | KẺ | CONVERSTAR | [Converse (B1-05)](https://shopping.saigoncentre.com.vn/vi/dang-dien-ra/converse-saigon-centre-step-into-the-new) |
| L3-02 | THẤU | J!NX | [JINS (L3-24/25)](https://shopping.saigoncentre.com.vn/en/store-directory/j-ns) |
| L3-03 | CHÀM | GASP | [GAP (L3-21/22/23)](https://shopping.saigoncentre.com.vn/en/happening/gap-more-to-love-more-to-save) |
| L2-38 | LỤC BẢO | LUSSH | [LUSH (L2-22)](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/lush) |
| L2-40 | LỐI | WEEKEND MAX MIRA | [Weekend Max Mara (L2-24)](https://shopping.saigoncentre.com.vn/en/store-directory/weekend-max-mara) |

The display identity does not change the shop dimensions, fixture seed or circulation. These are matched analogues, not the real lease identifiers.


### Approved art batch 12

| Game bay | Original internal name | Public identity | Real reference |
| --- | --- | --- | --- |
| L2-08 | TRÀ VÀNG | TEA WORTH GOLD | [TWG Tea Salon (L2)](https://twgtea.com/en/locations/vietnam/twg-tea-at-takashimaya-vietnam-level-2) |
| L1-04 | MÉRIDIEN | THE HOUR GLANCE | [The Hour Glass (L1-10)](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/the-hour-glass) |
| L5-01 | LỤC | LONG GRIN | [Longjing (L5-13)](https://shopping.saigoncentre.com.vn/en/store-directory/longjing-restaurant) |
| L5-23 | MÂM | GENKYO SUSHI | [Genki Sushi (L5-15)](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/genki-sushi) |
| B2-11 | SỢI | BAIKO KEN | [Baikohken (B2)](https://takashimaya-vn.com/en/exclusive-offer-for-takashimaya-members-additional-10-off-2/) |
| B2-14 | BẾP THAN | TSUKOJI GRILL | [Tsukiji Nakajima Suisan Grilled Fish (B212)](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) |
| B2-12 | SASA | TSUKOJI SUSHI | [Tsukiji Nakajima Suisan Sushi (B211)](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) |

The display identity does not change the shop dimensions, fixture seed or circulation. These are matched analogues, not the real lease identifiers.

## L1 Lê Lợi beauty frontage

After the watch corner on the [December 2026 Takashimaya L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg), two fragrance counters and then the skincare counter match game bays L1-05 through L1-07 in order. These are department store concessions, not numbered lease replicas.

| Game bay | New identity | Reference |
| --- | --- | --- |
| L1-05 THẢO | L’OCCITRINE | [L’Occitane Takashimaya](https://vn.loccitane.com/pages/he-thong-cua-hang), botanical perfume and beauty counter. |
| L1-06 CÉLESTE | XERVOIX | [Xerjoff at Takashimaya L1](https://takashimaya-vn.com/en/xerjoff-1861-collection-the-spirit-of-italy-captured-in-scent/), dedicated fragrance counter. |
| L1-07 NỤ | ELIXELLE | [Elixir at Takashimaya](https://takashimaya-vn.com/elixir-khai-truong-cua-hang-tai-takashimaya/), skincare after the fragrance bays. |

Original image-generated botanical, perfume and skincare marks use ochre, burgundy and ivory and fit the existing signage slots. No real logo, fixture, geometry, or tenant use changed.

## Five L5 restaurant signs on existing dining routes

These original PNGs reference the branch frontage or interior palette without reproducing real logos. No menu, door, path, frontage geometry, fit-out, or TSUKI identity changes.

| Game bay | Public name | Venue and fit |
| --- | --- | --- |
| L5-13 SẢ | Som Tấm Thai | [Som Tum Thai L5-18](https://somtumthai.com.vn/en/location/), beside the Sushi Hokkaido Sachi analogue TSUKI. |
| L5-15 TRE | Điểm Tức Tắc | [Dim Tu Tac L5-14](https://shopping.saigoncentre.com.vn/en/store-directory/dim-tu-tac) in the inward row toward Zone A. |
| L5-20 HƯƠNG | Jin Din Bun | [Jin Din Rou L5-07](https://jindinrou.com.vn/en/location/), start of the inward dining return. |
| L5-22 LỬA | Yakiniku Lite | [Yakiniku Like L5-05](https://dining-innovation.com.sg/yakinikulike/country/vietnam), the grill near the WC at the end of the dining return. |
| L5-24 CƠM | Kang Hơi | [Chang Kang Kung L5-01](https://changkangkung.com/chi-nhanh/chang-kang-kung-saigon-centre), next to the Gyu Shige analogue GYU SIZZLE. |

KATSU is intentionally unchanged: the game counter serves noodles, while the real neighboring concept specializes in breaded cutlets.

## L3 luggage and footwear-gallery pairings

The [December Takashimaya L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) shows the luggage concessions adjoining the JINS/GAP sequence. In the compressed game plan J!NX and GASP are followed by the two separate luggage bays. The mall pair MUJOSH and Birkenstock matches similarly adjacent eyewear and footwear bays in the game. These are circulation and use analogues; they are not a copied lease survey.

| Game bay | Public identity | Reference |
| --- | --- | --- |
| L3-04 TÀU | AMERICAN TOURLISTER | [American Tourister Takashimaya](https://americantourister.vn/pages/he-thong-cua-hang), luggage concession. |
| L3-05 RƠI | A.CARRY | [ace. international retailer locator](https://www.ace-dot.com/store/global.php), neighboring luggage concession. |
| L3-31 GỌNG | MUJOLT | [MUJOSH Saigon Centre L3-14](https://maisonrmi.com/stores/mujosh-saigon-centre), eyewear bay beside footwear. |
| L3-32 NHẢY | BURKENSTEPS | [Birkenstock Saigon Centre L3-15](https://maisonrmi.com/stores/birkenstock-saigon-centre), next bay from MUJOSH. |

Four original ImageGen brand marks use the existing fascia mounts. Neither luggage footprint, doorway, fixture, or aisle has moved.

## Four photo-referenced L1 and L2 identities

| Game bay | Public identity | Real source and mount |
| --- | --- | --- |
| L1-09 MÂY | RIMORA | [Rimowa L1-20](https://www.rimowa.com/us/en/storedetails/ho-chi-minh-city/rimowa-store-saigon-centre-45) and [branch photo](https://bazaarvietnam.vn/wp-content/uploads/2022/03/BZ-vali-rimowa-mo-concept-store-dau-tien-o-vietnam-1.jpg). Slim over-door fascia in the Coach-side luggage row, not RIVAGE. |
| L2-06 GOLF 09 | PAR & LONA | [Mark & Lona's Takashimaya counter](https://brand.markandlona.com/25w_vietnam_takashimaya/), gray shallow header on the smaller golf bay. |
| L2-07 TEE | HAZZLE GOLF | [Hazzys' Takashimaya location](https://hazzys-takashimaya.com/faq) and [branch photo](https://stylemagazine.vn/wp-content/uploads/4V0A1767.jpg). Recessed warm wall sign behind the rails rather than a hanging black panel. |
| L2-25 SÁNG | ONI STRIPE | [Onitsuka Tiger Saigon Centre](https://www.onitsukatiger.com/vn/vi-vn/store-finder/cua-hang-onitsuka-tiger-saigon-centre/) and [parent company's photo](https://assets.asics.com/system/media_libraries/24944/file.pdf#page=23). Charcoal atrium edge, opposite the Tommy and Cole Haan row. |

The [December 2026 L2 operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) supports the adjacent golf concessions and atrium placement. Original ImageGen designs use the fixed shop geometry. No furniture, fit-out seeds, openings or paths changed.

## Two basement pantry islands and one L5 ramen room

| Game bay | Public identity | Real reference and relationship |
| --- | --- | --- |
| B2-43 MUỐI | IRVISH | [IRVINS B2 snack kiosk](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/irvins), [actual kiosk photo](https://eatirvins.world/cdn/shop/files/saigon_center_600x.jpg?v=3759478428025967203); pantry kiosk near tea and the escalator return. |
| B2-26 QUÀ | ROYAL CRUMB | [ROYCE Vietnam](https://roycevietnam.vn/pages/lien-he), [actual Takashimaya counter photo](https://kilala.vn/data/upload/article/2724/Royce.jpg); chocolate-gift counterpart by MAROO STATION on the [official B2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg). |
| L5-05 MÌ SỢI | RAMEN ICHIBOWL | [Ramen Ichibanken](https://ichibankenramen.com.vn/en/location/?current=Saigon+Centre), [official exact-branch photo](https://5002121-s3user.vcos.cloudstorage.com.vn/ichibanken-prod/image/2025/9/10/7/hum1757489708232.jpeg). The mall's [public map](https://shopping.saigoncentre.com.vn/api/content?contentType=storeInfo&locale=en&skip=0&take=200) gives it a separate polygon within Oedo Alley; this is not inferred from the shared L5-09 suite code. |

Three original ImageGen signs use existing fascia faces. Preserve the pantry shelving, the ramen kitchen and generic existing menu, all fixtures and paths. Do not apply Botejyu to the hotpot dining room. The separate AZUKI SORA gelato fit-out below supersedes the earlier B2-19 hold.

## Fragrance and denim signs on two levels

| Game bay | Public identity | Real-world analogy |
| --- | --- | --- |
| L1-16 MOUSSE | DIPTIC | [Diptyque Saigon Centre](https://stores.diptyqueparis.com/en_hk/saigon-centre-diptyque-saigon-centre), [exact shop photo feature](https://dep.com.vn/di-san-thu-cong-viet-nam-trong-the-gioi-mui-huong-cua-diptyque-tai-saigon-centre/). Fragrance bay around the corner from the Jo Malone / Chanel analogues. |
| L2-35 XANH | DSQUBED2 | [Dsquared2 Saigon Centre distributor](https://www.maisononline.vn/blogs/news/dsquared2-the-new-spot-to-define-your-edge). Denim bay in the Zone A jewelry-facing group beside CNJ. |

Preserve both existing uses, placements and fitted objects. Assign original ImageGen marks only to the confirmed shops.

## L1 skincare island

L1-38 NÉN uses **LA PRÉLUNE**, an original ImageGen identity inspired by [La Prairie’s Takashimaya L1 counter](https://takashimaya-vn.com/en/from-switzerland-to-the-world/) and the [counter photographs](https://www.luxasia.com/wp-content/uploads/2024/06/La-Prairie-launches-in-Vietnam-BW-Confidential.pdf#page=2). The photos of the installed counter anchor the warm metallic fascia and a cobalt detail; the original crescent-and-pearl device distinguishes this fictional mark. Only the two faces of the existing suspended fascia, its visible finish, and the matching fitted counter labels change. Counter positions, display fixtures and circulation stay as fitted.

## AZUKI SORA gelato counter on B2

| Game bay | Public identity | Real-world analogy |
| --- | --- | --- |
| B2-19 ĐẬU | AZUKI SORA | [Takashimaya’s December 2026 B2 floor directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) shows Azabu Sabo between Katinat and Yamazaki; the [Saigon Centre store photo](https://media.balodeplao.com/images/azabu-sabo-bldl01.jpg) shows the wood, frozen case, and matcha-forward visual language. The game chooses its dessert bay immediately next to YUMAZAKI, not the real lease numbered B2-19, and uses an original mark and illustrated menu rather than the branch’s artwork. |

The matcha, black sesame and red bean panel and single-tier gelato case replace the generic pastry fit-out only in this bay. The ĐẬU furnishing seed, existing walls and aisle remain unchanged.

### B1-32 cosmetics arcade

**GƯƠNG → MIRROR CRATE** is a compact, fictional adaptation of the separately enclosed Beauty Box (real B1-09/10/11), supported by the [Saigon Centre directory](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/beauty-box), [brand's BG004 locator](https://beautybox.com.vn/stores/BG004), [December 2026 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg), and [photographer's exact branch images](https://haivu.studio/interior-photography/beautybox-takashimaya). The real Beauty Box is near Annacoco, Owndays, Converse and the escalator; the game has GƯƠNG as the enclosed cosmetics bay on the arcade by ANN, OWNDAZE and CONVERSTAR, distinct from its shallow cosmetics islands. This supports shared retail use and arcade relationship, not equal unit numbers or an exact three-unit fit-out. The original MIRROR CRATE artwork is unrelated to the real mark.


### B1-28 womenswear and accessories

**ANN → ANNA COQUELLE** is the game interpretation of Annacoco B1-06. The [operator's B1 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) and [mall directory](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/annacoco) link the actual tenant to the eyewear and Converse neighbors; the [architect's exact Takashimaya 2019 images](https://www.indochineart.com/en/projects/annacoco) support pale-pink fluting, lit niches, thin brass rails and oval mirrors. The game room is an adapted size and fit, not a match by equal lease numbers. Existing game arches, glazed windows, opening and furnishing seed stay. Handbags remain in the windows and selected ledges, with original hanging womenswear in existing wall fixtures.


### B1 Modernista fashion sequence — three scoped interpretations

The [December 2026 Takashimaya B1 directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) shows Iora → Rechic → The Leaf Closet → Joven → OLV before the Hoivu return. The [operator's Modernista listing](https://takashimaya-vn.com/khoe-sac-chao-thu/) confirms this is a women's local-fashion cluster. The game compresses this into a diagonal parade of fitted bays, so the following are relative-placement and merchandise adaptations, not claims about exact real unit numbers or fitted footprints.

- **B1-06 THU → RECHÉRIE**: [Rechic's exact branch locator](https://rechicbrand.com/vn/stores/) and [Takashimaya's 2024 branch footage at 82s](https://www.youtube.com/watch?v=RDZzx16GBFM&t=82s) support pale oak, black rails, a small check floor insert, and ivory/ink tailoring.
- **B1-07 VUÔNG → PETAL WARDROBE**: [same operator footage at 73s](https://www.youtube.com/watch?v=RDZzx16GBFM&t=73s) shows The Leaf Closet's open rail and saturated floral dress assortment; game stock uses lilac, coral and saffron instead of sharing a public campaign.
- **B1-09 TRIỀU → OVELA DENIM**: [same operator footage at 91s](https://www.youtube.com/watch?v=RDZzx16GBFM&t=91s) gives OLV’s warm wood, black rail and light feminine layers, while the [brand catalogue’s denim collections](https://www.olv.vn/collections/) support an indigo-led capsule in the existing game denim bay. The real branch is not denim-only.

All three use original fictional marks. The existing functions, footprints, seed variants and neighboring bays B1-08 and B1-10 are retained.

### B1 Modernista apparel and accessory bays

These interpretations continue the earlier Modernista group on the [December Takashimaya B1 floor plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg). Game bays follow the approved diagonal and are not copied leases.

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B1-05 VIỄN | KITTY KENSINGTON | [Cath Kidston’s Takashimaya boutique](https://cathkidston.com.vn/pages/he-thong-cua-hang) and [Takashimaya’s B1 accessory campaign](https://takashimaya-vn.com/cath-kidston-back-to-school-tang-ngay-uu-dai/). Heritage floral and patterned bags suit the accessories end of the parade; palette and fixtures are fictional, not claims about an exact branch photo. |
| B1-08 SỒI | JOVENARA | [Joven’s B1 store locator](https://joven.vn/pages/he-thong-cua-hang) and [Takashimaya’s dedicated Joven workwear collection](https://takashimaya-vn.com/basic-lounge-workwear24/). A warm, tailored workwear boutique separates this bay from its neighbors. The catalog guides the merchandise, not an exact reconstruction of the fit-out. |
| B1-10 MƯA | HOI VAN | [Takashimaya’s Modernista in-store video at 1:04](https://www.youtube.com/watch?v=RDZzx16GBFM&t=64s). Warm wood, softer draped dresses and a blue accent differentiate the end bay. The real corner return is compressed into the existing game frontage. |

The three marks are original raster artwork. Exterior sign, interior branding and staffed fixtures agree where present. The original shells, circulation and public materials stay in place.


### L3 café and home concessions

Relative positions and departments follow the [December Takashimaya L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg), adapted to the fixed game bays.

| Game bay | Original identity | Real branch and fit |
| --- | --- | --- |
| L3-01 BÙI | MORIYUZU CAFÉ | [Miyama’s Saigon Centre branch](https://shopping.saigoncentre.com.vn/en/store-directory/miyama-modern-tokyo-restaurant-cafe), [official menu](https://miyamacafe.com/menu/) and [branch lighting photographs](https://khangdyvenus.com/den-trang-tri-tai-quan-miyama-coffee.html) support the café use ahead of the eyewear gallery, pale oak, warm lattice lights, and composed desserts. The game compresses the route and does not reproduce the street view. |
| L3-07 NỒI | KOOK KRONIK | [Kitchen Koncept L3 branch directions](https://kitchenkoncept.vn/huong-dan-tim-dia-chi-cac-chi-nhanh-kitchen-koncept) and [exact distributor branch photo](https://miir.com.vn/gioi-thieu) show warm joinery and visible stainless cookware. Bright pots, dark cast pans and cream enamel are placed inside the existing casework. |
| L3-09 MƠ ÊM | AKEMORI LINEN | [Takashimaya’s Akemi L3 bedding collection](https://takashimaya-vn.com/en/akemi-tencel-campaign/) and the L3 household/bedding sequence support the use and placement. Soft woven linens and layered mock beds use the established fixtures, not a surveyed copy of the real shop. |

Three original raster marks replace generic campaigns within the selected concessions. L3-08 BÌNH, neighbouring tenants, public circulation and architectural outlines are unchanged.


### L5 Japanese dining return

These neighbouring game rooms adapt the Japanese dining cluster; they are not numbered lease copies. Keep TSUKI and GENKYO SUSHI separate.

| Game bay | Original identity | Real branch and fit |
| --- | --- | --- |
| L5-06 KIKU | SUSHI SORIN | [Oedo Alley’s Saigon Centre listing](https://shopping.saigoncentre.com.vn/en/store-directory/oedo-alley-japanese-food-village) lists Sushi Sen, also documented by [JETRO](https://japan-food.jetro.go.jp/library/aboutsupporter/restaurant/Southeast_Asia/Vietnam202405.pdf#page=3). The historic branch used belt service, but the game's own fitted sushi counter, plated dishes and seating are retained; no new belt or train is implied. |
| L5-07 LỒNG ĐÈN | ASANOMORI | [Asanoha’s official L5-09 branch](https://asanoha.com.vn/location/) specialises in Japanese hotpot. [Valor Studio’s photographs of this branch](https://www.valor.studio/portfolio/asanoha-restaurant) credit its pale timber, warm opal light and patterned screens to Red5studio and Takahiro, supporting the in-game finish and tabletop interpretation. The existing divided-broth tables and seating stay in place. |

Original ImageGen logos and distinct furnishing finishes were applied inside existing leases. No neighbouring shop, approved architecture, passage or collision plan changed.


### B2 Food Maison tea and cacao gifts

The [December Takashimaya B2 floor map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) places the TWG Retail Boutique near Royce’ and Marou Station, and Alluvia in the adjoining gift counters. Both fitted game islands are adaptations of this compressed retail cluster, not matches by numerical unit. Real B2-21 is a cheese tart shop, not the tea location.

| Game bay | Public identity | Branch evidence and merchandise |
| --- | --- | --- |
| B2-21 TRÀ NON | TEA WORTH GOLD BOUTIQUE | The [real B2 branch locator](https://twgtea.com/en/locations/vietnam/twg-tea-at-takashimaya-vietnam-level-b2) specifies a takeaway and retail boutique, distinct from its [L2 Tea Salon](https://twgtea.com/en/locations/vietnam/twg-tea-at-takashimaya-vietnam-level-2). The locator's wall image is generic. The two original counters show tea tins, porcelain and gift packs; the existing double-sided screen and suspended sign use the new B2 variant of the fictional mark. No seated salon was added and L2 was not changed. |
| B2-22 GẤC | ALLUVERRA CACAO | [Takashimaya’s B2 gift event](https://takashimaya-vn.com/bo-suu-tap-qua-tet-cao-cap-tu-tttm-takashimaya/) and [Alluvia’s craft range](https://alluviachocolate.com/) support the Vietnamese cacao gift counter. The mark is original. Colorful paper-wrapped bars and boxed assortments distinguish it from ROYAL CRUMB and MAROO STATION; no exact fixture-photo claim. |

Both existing islands and all public aisles remain in place.


### L2 bakery café and styling salon

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L2-04 BỘT MÌ | PAULIER | [PAUL's Saigon Centre branch](https://www.paul-bakeries.com/stores/saigon_center), the [operator's December L2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg), and the [branch gallery](https://www.vinaspot.com/en/v/paul-vietnam-d1) support a French bakery café with plated pastries, breads and blue bistro seating by the diagonal apparel run. The game café is on the other side of the two apparel neighbours within its compressed arcade; it is not Armani Exchange's real lease L2-04. |
| L2-15 MINA | ATELIER FINCH | [Atelier Fine's official branch and service details](https://atelierfine.vn/), [salon photographs](https://atelierfine.vn/img/img2.jpg), and [Takashimaya's salon page](https://takashimaya-vn.com/en/hair-salon-atelier-fine-tet-business-hour-annoucement/) support the service use and dark timber, full mirrors and individual styling seats. The game uses its appointed salon bay, not an exact copy of the real footprint. |

Original logos and fitted merchandise make each space distinctive. The leases, entrances, aisles and neighbouring displays do not change.


### L1 adjacent skincare and fragrance counters

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L1-37 TÚ | CLEF DE SOIE | The [operator’s L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) puts Clé de Peau Beauté beside La Prairie in the same sequence; the [Takashimaya product range](https://online.takashimaya-vn.com/cle-de-peau-beaute) supports facial-care jars and testers, not a generic perfume display. |
| L1-39 AMBRE | ARMANNO PARFUM | The [same operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) and the [actual Armani Beauty branch fit-out](https://asapdnb.com/armani-beauty-store-at-takashimaya-hcmc/) support a distinct fragrance counter with charcoal, ivory and an oxblood accent. This is separate from ARMANNO EXCHANGE. |

LA PRÉLUNE remains between these two counters. Their fittings use the existing footprints, with no change to the Lê Lợi route or public circulation.


### L3 outdoor gear and running specialist

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L3-06 ĐỈNH | KOLUVERRA | The [Columbia locator and branch photo](https://columbia.vn/pages/danh-sach-cua-hang), [Takashimaya L3 confirmation](https://takashimaya-vn.com/columbia-sam-do-he-nhan-qua-cuc-chat/) and [December L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) show a technical outdoor concession near the luggage section. The compressed game bay follows A.CARRY before household goods, with original built-in cabinets refitted for jackets, boot displays and packs. |
| L3-33 BAY | HOKAVEN | The [HOKA store locator](https://vn.hoka.com/pages/he-thong-cuu-hang), [Saigon Centre directory](https://shopping.saigoncentre.com.vn/en/store-directory/hoka) and [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) place the real sneaker specialist at L3-11 near Mujosh and Birkenstock, but in a different succession. Game L3-33 is the analogous sports bay near MUJOLT and BURKENSTEPS, not the real L3-33 lease. A blue shoe wall and compact passive fitting gauge use the existing casework and till footprint. |

Both are original in-game brands. No fixture footprint, public route or L4 garden changes.


### L2 adjacent citywear and knit shoes

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L2-42 TÁM | DENYRK | The [Saigon Centre launch](https://shopping.saigoncentre.com.vn/en/happening/dkny-grand-opening-discover-the-heart-of-new-york-collection), [ACFC branch](https://www.acfc.com.vn/blog/he-thong-cua-hang-dkny-viet-nam.html) and [December L2 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) confirm DKNY L2-16 and the adjacent footwear tenant. The game bay adapts urban workwear, coats and bags on the existing fixtures; no exact fit-out photograph comparison is claimed. |
| L2-43 CỎ | VIVELORA | The [official VIVAIA locator](https://www.vivaia.kr/en/pages/find-a-store), [exact Saigon Centre opening](https://kenh14.vn/vivaia-thuong-hieu-giay-duoc-sao-hollywood-cung-chieu-chinh-thuc-dat-chan-den-viet-nam-voi-cua-hang-dau-tien-tai-tphcm-21525042415444318.chn) and [same map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) identify the knit-flat retailer at L2-16A. The game bay directly adjoins DENYRK and uses the existing fitting seat and floor-plan footprint with its own woven shoes. |

The real and game leases use different IDs. The existing entrances, floor fixtures, and circulation remain.


### B1 office tailoring and capsule coffee

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B1-36 NẾP | G2FOLD | The [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) puts G2000 B1-01 beside Nespresso B1-02 on the same exterior arcade. [G2000 Vietnam](https://g2000vn.com/thoi-trang-cong-so-g2000/) supports professional apparel for both men and women. The analogous game frontage carries its own office tailoring and fitted displays, not a replica of an unverified permanent storefront photo. |
| B1-37 NÂU | NIOSPIRA | The [mall listing](https://shopping.saigoncentre.com.vn/en/store-directory/nespresso), [brand locator](https://nespresso.vn/vn/vi/store-locator) and [August 2025 B1 reopening](https://vnexpress.net/nespresso-tro-lai-saigon-centre-voi-dien-mao-moi-4926869.html) support a capsule, machine, and tasting boutique beside the apparel space. NIOSPIRA reuses the approved seats and serves as a tasting boutique rather than a generic bakery counter. Older L1-era photos were not used as evidence of the current B1 fit-out. |

Both game rooms keep their floor layout, entrances and public routes.


### B2 Thai boat noodles and Southern Vietnamese squid noodles

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B2-16 TÂM | MỰC ÔNG TÂM | The [December Food Maison map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) and [current Takashimaya tenant reference](https://takashimaya-vn.com/ngay-hoi-thanh-vien-giam-them-10-tren-tong-hoa-don-cung-nhieu-uu-dai-hap-dan-khac-4/) locate Hủ Tíu Mực Ông Diệm at B2. Its real counter is on the inner island; the game uses a different diagonal quick-service bay. Light rice noodles, pieces of squid and shrimp are a food/category adaptation, not an exact photographed fit-out. |
| B2-37 THUYỀN | SKIFF SIAM | The [mall directory](https://shopping.saigoncentre.com.vn/en/store-directory) lists Boat Noodle at B2-03/04; the [exact branch build gallery](https://vietfoundation.com.vn/vi/boat-noodlesaigon-centre) and [exact branch interior and dishes](https://www.vinaspot.com/en/eat/boat-noodle-bangkok-saigon-centre) support warm timber, booths, small dark-broth Thai noodles and grilled skewers. The game room uses the existing THUYỀN fixtures, not the real numbered lease. |

The redesigns distinguish queue service from seated dining and do not alter doors, circulation or neighbouring CAY.


### L5 ginseng tea and gelato kiosks

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L5-16 NHÂN SÂM | ROOTSEON | [Saigon Centre’s Ginseng House directory](https://shopping.saigoncentre.com.vn/en/store-directory/ginseng-house) locates the real Korean-ginseng retailer at L5-K6. The [Ginseng House tea listing](https://uat.scj.vn/tra-ca-phe/11876-9761-tra-sam-han-quoc-korean-ginseng-tea-3g50-goi.html) supports tea sachets and retail gifts. The game adapts this product category at its two original tea-island counters; no exact branch photograph or health claim is made. |
| L5-18 MÁT LẠNH | iGELORA | The [Saigon Centre Lê Lợi branch listing](https://shopeefood.vn/ho-chi-minh/igelato-saigon-centre-le-loi) places iGelato on L5; the [mall’s 2025 event](https://shopping.saigoncentre.com.vn/en/happening/japan-festival-booths-1) confirms the gelato product, not a current permanent lease. The game adapts the public-facing dessert island for handcrafted gelato and fruit sorbet; flavours and visual identity are original, no current real kiosk number claimed. |

The existing public aisles and L5-17 the 351F are unchanged.


### L3 summer sandals and women's tailoring

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L3-29 CÁT | HAVATERRA | [Saigon Centre](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/havaianas) and [Maison’s store list](https://www.maisononline.vn/pages/he-thong-cua-hang) put Havaianas at real L3-32. Its [Saigon Centre collection promotion](https://havaianas.com.vn/en/pages/promotion-saigon-centre) supports a distinct bright rubber flip-flop range. The game adapts this speciality on CÁT's existing shoe-frontage fixtures within the compressed sports arcade, not in the real lease number. |
| L3-34 LAN | MIANVELL | The [current L3 directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) places Miana next to Hoka, analogous to LAN's adjacency to HOKAVEN. The [Miana Vietnam product and store information](https://miana.com.vn/m/gioi-thieu.aspx) supports distinctive mature women’s office tailoring. The new stock is original, not a reconstruction of an unverified permanent storefront photo or a commercial collection. |

The existing shop layouts, wall fixtures, display supports, tills and aisle stay in place.


### B1 occasionwear and L2 pleated fashion

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| B1-04 GẤP | CHILVANA | The [mall's Chileno listing](https://shopping.saigoncentre.com.vn/vi/dang-dien-ra/chileno-ton-vinh-ve-dep-nguoi-phu-nu-viet) confirms the B1 branch. The [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) separates Chileno B1-4A and Wink Perry B1-4B. The game's wide fashion unit and glazing remain original; the dress collection is a type match, not a reconstruction of either lease or a verified current storefront. |
| L2-16 DẢI | PLEAT KOVIA | [Saigon Centre](https://shopping.saigoncentre.com.vn/en/store-directory/pleats-kora) and its [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) put Pleats Kora at real L2-14 between Maestro and Chlo.D Kenneth. [Trang Tien Plaza](https://trangtienplaza.net/brand/pleats-kora/) identifies the distinctive pleats. The game analogue is on its same-floor fashion/service return; no exact neighbours, geometry, lease number or storefront photo claimed. |


### L3 porcelain and L4 travel retail

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| L3-19 SỨ | NORIKASA | [Noritake](https://noritake.vn/pages/he-thong-cua-hang) lists the current L3 Takashimaya showroom. The [exact-branch launch](https://noritake.vn/blogs/tin-tuc-su-kien/noritake-vietnam-khai-truong-showroom-moi-tai-takashimaya-buoc-tien) shows porcelain table sets, tea service and gifts. The game's three original island cabinets preserve the compact layout; no claim of a replica of the real showroom or its fixtures. |
| L4-21 LĂN | SAMSONIVA | [Saigon Centre](https://shopping.saigoncentre.com.vn/en/store-directory/samsonite) and [Samsonite Vietnam](https://samsonite-vietnam.com/pages/he-thong-cua-hang) independently list L4-01; their [current branch product promotion](https://shopping.saigoncentre.com.vn/en/happening/happy-holiday-upgrade-your-journey-with-samsonite) and [product literature](https://samsonite-vietnam.com/products/vali-keo-proxis) guide the molded-shell travel retail identity. Same-floor luggage use and public arcade are a placement analogue; no verified exact present storefront image or agreement of lease numbers. |


### L1 essence and L2 optical gallery

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| L1-42 LUMIÈRE | ESSELYRA | [December operator L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) places SK-II near Armani Beauty; [SK-II Vietnam](https://www.skii.com.vn/brand-statement) and the [branch launch](https://vnexpress.net/dan-sao-viet-du-ra-mat-cua-hang-chinh-hang-sk-ii-4660309.html) substantiate the L1 essence counter. The game island is opposite ARMANNO PARFUM; the frosted bottles and crystal motif are original, not copies of the real packaging or floor geometry. |
| L2-48 KHUNG | APERTURE & BOW | The [Takashimaya eyewear counter notice](https://takashimaya-vn.com/en/branded-eyewear-summer-sale-upto-50/) specifies L2 and a multi-brand optician. [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) shows it beside international fashion and Marimekko. The game optical island adjoins apparel on the inward return. Display and stock are original, with no claim of surveyed real footprint or copied frame brands. |


### B1 travel and flats, B2 dining and patisserie, and L2 pattern studio

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| B1-22 NỐI | BRISCOVI | The [December operator B1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) puts Bric’s/Cromia near JacQ and customer service. The [operator's Bric’s collection](https://online.takashimaya-vn.com/brics-brand.brics) and [brand holdall](https://bricstore.com/products/life-cargo-duffle-bag) guide the canvas, leather trim and soft weekenders. The compact game island retains four cabinets and its center divider, not a re-created real lease. |
| B1-23 MIÊN | JACQORA | The [December B1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) and [JacQ branch list](https://jacqconcept.com/contact-us/) confirm the accessory approach. The [actual brand's flats range](https://jacqconcept.com/shop/ols/products/j-flat-red) informs the round toes and leather uppers in the game bay and existing consultation fixture. |
| B2-31 CHẢ | TRUFAVO | [Truffle & Co.](https://www.truffleco.vn/locations) lists the exact B2-6B/07 Express branch near the bakery/coffee crossing, and its [branch menu](https://www.truffleco.vn/sgc-menu) supports the pasta speciality. The game's seated CHẢ shares the public food return but is not the exact store footprint; original seats and gameplay menu are retained. |
| B2-32 BÁNH | CHÂTEFRAIS | [Châteraisé's locator](https://www.chateraise.co.jp/shoplist/detail/165) puts it at real B2-05 and the [mall's branch cherry-cake feature](https://shopping.saigoncentre.com.vn/en/happening/a-sweet-cherry-cake-for-a-sweet-10) supplies the cream/fruit pastry reference. The game uses those cues in its existing chilled pastry counter and gift shelving, not the actual lease geometry. |
| L2-51 DÁNG | MARIVEKKA | The [December L2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) places Marimekko next to the eyewear concession; in game DÁNG faces APERTURE & BOW. The [department store's print-tote promotion](https://takashimaya-vn.com/en/get-a-free-unikko-tote-bag-with-purchases-over-vnd-6000000/) confirms the printed apparel/accessories cue. The game textile is an original angular motif, not the real pattern or footprint. |


### L3 home appliances and retro sneakers, and L5 griddle dining

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| L3-20 CHÉN | KIVAFER | The [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) places Tefal adjacent to Noritake in Household. The [operator's Tefal L3 promotion](https://takashimaya-vn.com/uu-dai-giam-gia-50-mung-tefal-70-nam/) and [official nesting cookware](https://www.tefal.com.vn/products/tefal-ingenio-unlimited-l7639393) support the practical appliance and cookware direction. The game island sits across the same aisle from NORIKASA; this is a same-use placement, not the real specialty lease number or fixture layout. |
| L3-30 ROCK | URBAN INNING | The [mall's MLB directory](https://shopping.saigoncentre.com.vn/en/store-directory/mlb) and [branch opening](https://shopping.saigoncentre.com.vn/en/happening/mlb-saigon-centre-officially-open) document the real L3-31 near Havaianas. [The distributor's shoe range](https://www.maisononline.vn/blogs/news-1/mua-giay-mlb-chinh-hang-o-dau) informs retro sneaker use. ROCK remains in the in-game shoe row next to HAVATERRA. Apparel and model designs are original; no existing league or team name or logo is used. |
| L5-08 HỒNG | BOTEYORI | [Botejyu's official Oedo Alley branch](https://botejyu.co.jp/shop_detail/vietnam_takashimaya/vietnam_takashimayashop_search) and the [mall's L5-09 directory](https://shopping.saigoncentre.com.vn/en/store-directory/botejyu-okonomiyaki) substantiate the Osaka griddle type. HỒNG is the neighboring grill on the game's Japanese-food run, not ASANOMORI hotpot or TSUKI sushi. Its timber/amber treatment is original art direction and does not reproduce the real branch photograph or lease geometry. |


### L3 tennis, digital watches and kitchen preparation

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| L3-18 VỢT | WILVEX TENNIS | [Wilson's Saigon Centre locator](https://www.wilsonsports.com.vn/pages/wilson-vietnam-stores) lists the department branch (inside Men's Section), and [Wilson's tennis range](https://www.wilsonsports.com.vn/collections/tennis) supports the racket concept. The [December L3 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) puts it opposite Fashion Watches near vertical circulation. The game adapts the same specialist retail type on the existing low VỢT divider and seven fixtures; it does not add an overhead sign or reproduce the actual location. |
| L3-17 BA GIỜ | CASIQO | [Casio's branch locator](https://locator.casio.com/en-VN/store/wat/details/123916) corroborates the Takashimaya watch counter and the [operator L3 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) places it within the Fashion Watches department. The nearby game watch island keeps four existing sales cases and its original screen. The digital watches and sign are original; no exact real brand marks or retail lease are asserted. |
| L3-08 BÌNH | HUROVA PRESS | The [operator L3 home promotion](https://takashimaya-vn.com/deal-xin-nha-xinh/) and [operator's December L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) put Hurom/Wells in the Kitchen Koncept/Akemi household zone. [Hurom Vietnam's appliance information](https://hurom-vietnam.vn/nang-tam-suc-khoe-tan-huong-cuoc-song-voi-may-ep-cham-hurom/) supports the slow-press and separate pulp chamber. Game BÌNH between KOOK KRONIK and AKEMORI LINEN adapts that category, not an exact fixture list or branch photograph. |


### L3 linens and family retail, and L5 udon

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| L3-22 GỐI | JEN PELLO | The [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) and [department household programme](https://takashimaya-vn.com/en/household-fair-3/) place Jean Perry bedding on the real family/household turn. [Jean Perry's Vietnam range](https://jeanperryvietnam.com/) supports pillows and linens. The game island keeps its original lounge demonstrations and displays the bedding on those existing fixtures, not a reproduction of the real department store. |
| L3-24 KHỐI | BLOKONIQ | The [December L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) and the [operator's building-toy event](https://takashimaya-vn.com/en/festive-tet-special-lego-promotions-at-takashimaya/) substantiate a small toys grouping alongside children's clothing. The game adapts the smaller counter, not the Collectible Toy Zone. It uses original shapes, kits and models, not the actual toy line's brand marks, packaging or figures. |
| L3-25 NẮNG MAI | BALIMIU KIDS | The [same December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) places Balabala beside the small Toys concession. The [brand's Vietnam range](https://balabala.com/pages/vn) supports colourful children's clothing. The two game islands mirror that functional adjacency but do not claim the same footprint. |
| L5-21 KATSU | TAMONARI UDON | The [mall's Oedo Alley description](https://shopping.saigoncentre.com.vn/en/store-directory/oedo-alley-japanese-food-village) names the historical Tamoya Udon concept at L5-09. The game KATSU is an established Japanese noodle unit on a different dining return, not the real lease or a claim that Tamoya operates a separately branded branch today. Original thick udon displays preserve the seating, counter and gameplay. |


### B2 gifts, L1 fragrance, L2 watches and L3 keys

| Game bay | Installed identity | Evidence and retained fit |
| --- | --- | --- |
| B2-25 KẸO | SAOBITE | [Star Kitchen's branch page](https://www.starkitchen-vietnam-gift.com/services-1) identifies its exact B2 shop and gift sweets. The [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) puts it in the sweets and gifts grouping. The game counter's nearby sweets, scale and uses are analogous; its original gift graphics, shelves and products are not replicas of the real lease or boxes. |
| L1-36 NOIR | TOREN NOIR | The [December L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) locates Tom Ford Beauty near the Hermès/Cartier/Burberry strip; [November 2026 branch features and photographs](https://www.tatlerasia.com/style/beauty/tom-ford-beauty-grand-opening-first-store-in-vietnam-at-takashimaya-vn) show ebony, marble and a fragrance-focused counter. The game island faces BEARBERRY in an analogous aisle, not a claim to an exact real floor position. New flacons and graphics are original. |
| L2-50 MÚI | THÀNH NHỊP | [Thanh Phat's store locator](https://donghothanhphat.vn/pages/lien-he), [Longines' concession listing](https://www.longines.com/store/id/thanh-phat-watch-saigon-center-ho-chi-minh-city-1644583) and the [December L2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) substantiate L2-K4 and analog watches in the fashion and accessory area. The game island keeps its physical clock and original cases with original dress watches, not a copy of the real concession layout or product faces. |
| L3-16 KHUÔNG | YAMAREI KEYS | [Yamaha Vietnam](https://vn.yamaha.com/vi/news/2026/don-mua-le-hoi-cung-yamaha-tai-takashimaya.html) confirms the L3 Takashimaya music corner. The [operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) and [manufacturer launch video](https://www.youtube.com/watch?v=72vNCmp2nRo) corroborate the family and home crossover. The game adapts static keyboard specimens to existing audio fixtures without adding playable controls or reproducing the actual lease. |


### B2 tea, B1 leather and L4 listening demos

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B2-39 THẠCH | PEARL STEEP | [Mall directory](https://shopping.saigoncentre.com.vn/en/store-directory/gong-cha-viet-nam), [operator B2 map](https://shopping.saigoncentre.com.vn/Data/Sites/1/media/b2-280126.jpg) and [Gong Cha branch listing](https://gongcha.com.vn/en/cua-hang/gong-cha-saigon-center/) place the real B2-02 tea counter by Boat Noodle. The existing game tea bay is by the SKIFF SIAM dining return. A [branch photograph](https://media.triple.guide/triple-cms/c_limit%2Cf_auto%2Ch_1024%2Cw_1024/7a225627-d892-4644-9c2d-d44cbe8fc051.jpeg) supports timber and horizontal menus; [brand menu](https://gongcha.com.vn/danh-muc/menu-hien-tai/) supports tea and toppings. This is a fictional analogue with original art and stock, not matching unit numbers. |
| B1-14 NEIGE | EVORIAN LEATHER | [Efora's locator](https://efora.vn/he-thong-cua-hang/) names branch 103-8 on Takashimaya B1; its [published concession photo](https://efora.cdn.vccloud.vn/bfc/image/transform/width%3D1600%2Cquality%3D80/wp-content/uploads/2026/03/2063209326575416178.jpg) supports the light marble and leather handbag display. The [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) places the real counter in the accessory and cosmetics area; the game island is at the comparable B1 transition. Positions and fit-out are not replicas. |
| L4-22 TẦN | BOSOUND | The [documented L4 Bose opening and branch photographs](https://stereo.vn/tin-tuc/xu-huong/mai-nguyen-khai-truong-cua-hang-chuyen-ve-am-thanh-va-bose-store-tai-sai-gon-centre-7703.html) support a same-floor audio showroom analogue: over-ear headphones, portable speakers and home soundbars on lit white/charcoal counters and warm wood. The [mall's 2026 campaign](https://shopping.saigoncentre.com.vn/vi/dang-dien-ra/ky-nghi-le-se-co-gi-neu-thieu-nhung-giai-dieu-tu-bose) still referenced L4 then; current opening and exact unit equivalence are unverified. Only L4-22's existing fixtures are reskinned. |


### L2 botanical body-care island

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L2-53 MÁT | THE BOTANY ROOM | [Saigon Centre's directory](https://shopping.saigoncentre.com.vn/en/store-directory/the-body-shop-vietnam) identifies The Body Shop at L2-K1; the [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) puts the real island beside the central escalator. The game uses the comparable narrow L2 body-care island at the inward circulation return. The mall gallery depicts products rather than a verifiable permanent fixture photograph. It supports body-butter jars, wash pumps and gift stock, not a copied storefront or exact bay match. |

The original two counters, suspended sign envelope and promotional frame are retained. The fictional fixtures use olive lacquer, oak, pale stone, independent botanical artwork and original jars/sachets.


### B2 Japanese set dining; L1 travel leather; L2 comfort footwear; L3 die-cast vehicles

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L1-19 LỤA | MAVEMONT | [Saigon Centre](https://shopping.saigoncentre.com.vn/en/store-directory/mcm), [MCM's branch locator](https://us.mcmworldwide.com/en_US/stores/mcm-ho-chi-minh-city-saigon-centre/1000000672), and the [December L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) associate the real L1-18 leather store with the luxury row by Chanel. The game leather boutique borders CHANELLÉ. [2025 exact branch reopening coverage](https://beautylife.com.vn/dan-sao-gay-sot-tai-khong-gian-moi-cua-mcm/) confirms current travel-leather merchandising; original backpacks, duffels, cases and campaign cards remain fictional and are not copied products or a surveyed replica. |
| L2-20 LES PAS | NORDVELT | [Mall listing](https://shopping.saigoncentre.com.vn/en/store-directory/ecco-vietnam), [ECCO locator](https://eccovietnam.vn/pages/stores-addresses) and the [December L2 operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) locate ECCO L2-08A beside Cole Haan and the footwear return near Geox. The game has the same functional shoe loop with GEOZ and SOLE HAAN. [Branch photos](https://guidebold.com/guide/ecco-saigon-centre-quan-1-tphcm/) support pale shelves and comfortable dress/casual product balance, not an exact shop footprint or copied stock. |
| B2-10 HỘI QUÁN | KATSU IORI | [December 2026 Takashimaya floor directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) places Tonkatsu Ito and Boulevard immediately before Baikohken on the angled Food Maison dining row; the existing B2-10 seated bay opens the comparable game row immediately before BAIKO KEN. The [branch fit-out account](https://www.hoshizaki-sea.com/portfolio-items/tonkatsu-ito/) confirms Takashimaya B207, April 2026 opening and Japanese cutlet sets. An analogue, not the real lease: fit-out uses original panko trays and muted timber with existing geometry and booth heights. |
| L3-23 XE CON | TAMOTREK | [Takashimaya identifies a Tomica die-cast specialist on its third floor](https://takashimaya-vn.com/en/tomica-mega-sale-at-takashimaya-up-to-50-off/). The [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) shows Tomica on the long Toys run across the family aisle from the small LEGO/Balabala grouping. The analogous game island sits opposite BLOKONIQ and BALIMIU KIDS. Its existing twelve cabinets and center divider display original city hatch, fastback and utility van miniatures, and original packaging; no permanent frontage photograph, exact lease or real product design is assumed. |


### B1 walking shoes, L1 scent library, L2 textile totes and L3 first walkers

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L1-40 LYS | PENWICK & ROWE | [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) and [the exact January 2026 LUXASIA launch](https://www.tatlerasia.com/style/beauty/kilian-paris-penhaligons-maison-francis-kurkdjian-launch-at-takashimaya-saigon-centre-vn) place Penhaligon’s in the niche fragrance grouping beside Tom Ford Beauty. The game sits by TOREN NOIR and retains four original trial counters and the shallow divider. Rounded original bottles and printed folio notes are an adaptation, not a reproduction of product bottles or the real lease. |
| L2-47 MƯỜI | THREADWING | [Takashimaya's opening](https://takashimaya-vn.com/en/coming-soon-ballchain-only-official-store-in-vietnam/), [current brand locator](https://atelier-formare.com/user_data/shop_list.php?area=fc) and [December L2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) support an open Ball & Chain accessories concession selling embroidered cloth totes. The game's open display is a similar category and format, not the same position. [Official Siam product display](https://siamtakashimaya.co.th/brand/ball-and-chain) illustrates soft textile goods, not the layout of the Saigon Centre branch. The game uses entirely original embroidery and stock. |
| B1-24 BƯỚC | SOFTSTRIDE | [December B1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) places the Skechers concession beside JacQ and Bric's/Cromia on the Takashimaya Shoes & Bags strip, matching the game's contiguous BRISCOVI → JACQORA → BƯỚC walk. The [brand’s Vietnam announcement](https://www.linkedin.com/company/skechers-vietnam) describes a women’s lifestyle counter; the [distributor’s women’s knit walking-shoe range](https://www.maisononline.vn/products/skechers-giay-luoi-nu-gowalk-arch-fit-2-0-125310-1) informs original knit, slip-on and rocker-sole demo stock. This is the B1 concession analogue, not the separate L3 store, a lease match or a measured fit-out. |
| L3-26 GIẤY | MIRUKO HOUSE | [The brand confirms its exact Miki House Takashimaya branch on L3](https://www.mikihouse.com/shop/detail/1147); [Takashimaya dates the 2025 opening](https://takashimaya-vn.com/en/miki-house-store-grand-opening/) and the [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) groups it with Balabala. [First-walker range](https://mikihouse.com/products/shoes/) supports the original rounded infant shoe line. Next to BALIMIU KIDS, GIẤY keeps its prior two rails and plinth, replacing generic merchandise with woven bib overalls, linen gifts and first shoes. Game art, cabinets and proportions are original, not a reconstruction of the actual branch. |


### L1 marine fragrance, L3 collectible and optical displays, B1 woven accessories

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L1-33 N° 8 | CRESTVANE | [Takashimaya's Creed product and counter page](https://takashimaya-vn.com/en/creed-millesime-imperial-3/), [authorized distributor](https://ahperfumes.vn/creed-va-dau-an-tet-binh-ngo-2026-khi-tinh-than-tu-do-thang-hoa-cung-huong-thom-bieu-tuong-aventus-n168324.html) and the [December L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) establish a permanent fragrance counter in the same L1 niche grouping as Tom Ford. The game places this original marine-toned perfume line west of TOREN NOIR and preserves its two existing counters. No exact permanent counter photo or footprint is claimed; the atrium promotion and Hanoi boutique are not the same place. |
| L3-13 TRÒN | SUNWINK STUDIO | [The brand's Saigon Centre page](https://sunniesstudios.com/pages/saigon-center-vietnam), [mall directory](https://shopping.saigoncentre.com.vn/en/store-directory/sunnies-studios), [distributor list](https://www.acfc.com.vn/blog/he-thong-cua-hang-sunnies-studios.html) and [exact branch opening photographs](https://dep.com.vn/tang-thanh-ha-xuat-chieu-voi-thuong-hieu-kinh-mat-thoi-thuong-sunnies-studios/) support L3-K1 and a vintage-frame display with soft pastels. The game is an existing shallow browse-in optics bay on another turn. The original tinted stock, mountings and graphics are not a replica of the real brand or measured footprint. |
| L3-12 NẮP | KAPSUMI | The [brand’s permanent world store locator](https://bandainamco-am.co.jp/en/others/gashapon-bandai-officialshop/store/world_store/) and [Takashimaya’s branch announcement](https://takashimaya-vn.com/en/the-huge-wave-of-gashapon-is-coming-to-takashimaya-ho-chi-minh-summer-event-you-cant-miss/) confirm the L3 capsule-toy specialist. The [December L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) puts it at the end of the real Collectible Toy Zone. Game NẮP is the adjacent department toy bay to VIÊN BI and captures the use and clustering, not the real lease. Existing wall and cabinet locations receive original capsule-sample exhibits and passive display modules, without interactive sales, a random mechanic, licensed products or copied equipment design. |
| B1-20 DỆT | LOOMFIVE | [Chautfifth's B1 Takashimaya listing](https://chautfifth.com/pages/stockists), the [operator's B1 accessories feature](https://takashimaya-vn.com/phong-cach-sac-thu/) and [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) place Chautfifth next to Efora on the cosmetics/accessories approach. DỆT is the nearest otherwise unnamed bags island to EVORIAN LEATHER (9.20 m center-to-center); original canvas tote, padded crescent and gathered pouch stock distinguish it from EVORIAN's leather silhouettes. [Brand's fabric collection example](https://chautfifth.com/products/tui-xach-oversize-flower-s) is a material reference only. No exact lease or exact shop-photo reconstruction is claimed. |


### B2 Japanese sweets, L1 crystalline fragrance, L2 leather bags and L3 insulated drinkware

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B2-24 MƠ | KISARAGI SWEETS | [Minamoto Kitchoan's overseas locator](https://www.kitchoan.co.jp/en/shops/oversea/), [maker's exact Ho Chi Minh branch photograph](https://www.kitchoan.com/wp-content/uploads/2019/04/oversea_06.jpg), [Takashimaya confectionery](https://online.takashimaya-vn.com/banh-dorayaki-dau-do--s220609167) and [operator B2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) anchor Japanese gift sweets on the B2 Food Maison return. The fictional bakery island keeps its case fronts and divider and does not add a hanging fascia; signage and food displays are original. |
| L1-44 MUSE | MAISON VERACIEL | The [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg), [LUXASIA's covered opening event](https://www.tatlerasia.com/style/beauty/kilian-paris-penhaligons-maison-francis-kurkdjian-launch-at-takashimaya-saigon-centre-vn) and [photographs of the exact Saigon Centre section](https://cdn.tatlerasia.com/tatlerasia/i/2026/01/16150243-mfk-pr-1_cover_1600x1067.jpg) inform the light, faceted fragrance and gift presentation. The game's three original perfume counters remain in the same themed aisle; no match of the surveyed lease or copied product shapes is assumed. |
| L2-45 GÓC | MARLOW JUNCTION | [Distributor's exact concession opening](https://tamsonvn.com/dan-fashionista-hoi-ngo-tai-su-kien-khai-truong-cua-hang-moi-cua-marc-jacobs/), [current store information](https://tamsonvn.com/marc-jacobs-new-space-new-season/) and [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) put the permanent L2-213 Takashimaya branch close to Ball & Chain, comparable to the fashion-and-accessories return near game THREADWING. The game keeps the fitted open bag island and its divider. Handbags, ribbons and graphics are original, not a replica of the retailer or its ready-to-wear space. |
| L3-51 LÁ NƯỚC | STANVEIL | The [mall launch](https://shopping.saigoncentre.com.vn/vi/dang-dien-ra/stanley-saigon-centre-your-new-tropical-destination) and [distributor's L3-K9 listing](https://maisonrmi.com/stores/stanley-saigon-centre) establish a themed insulated-drinkware concession on the atrium bank shown in the [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg). The slim game island shares the activity and general corridor by FUJIFRAME; this is not an exact position match. Display vessels have original profiles and reusable carry caps. |


### B1 curated beauty, L1 Japanese cosmetics, L2 French-Japanese knits and L3 occasion childrenswear

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B1-30 MÀU | PRISM EDIT | [December B1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg), [exact Celeb Beauty counter opening](https://celebbeauty.net/blogs/news/celeb-beauty-chinh-thuc-co-mat-tai-takashimaya-diem-den-moi-cua-gioi) and [2026 skin and SPF trial counter event](https://celebbeauty.net/blogs/news/edit-b-chinh-thuc-co-mat-tai-celeb-beauty-takashimaya) identify the open B1 cosmetics counter across the accessories area. The game's established MÀU dedicated vanity retains all three testers and relative approach, with independent products and artwork, not a measured copy. |
| L1-45 JADE | SHIROMEI | [Current Shiseido locator](https://www.shiseido.com.vn/vi/Storelocator), [Takashimaya's current L1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) and [archival photograph of that branch opening](https://dep.com.vn/shiseido-ra-mat-cua-hang-duong-dai-thu-5-tren-the-gioi-tai-takashimaya-sai-gon/) support an original Japanese cosmetics experience near the maison fragrance brands. The game retains the existing open try-on footprint and independently designed lip colors, compacts and foundation pumps. The historical image is not a claim of current exact décor. |
| L2-46 MẦM | MAISON KIVARA | [Current distributor address](https://tamsonvn.com/lien-he/), [store photographs](https://tamsonvn.com/maison-kitsune-cua-hang-moi-tai-takashimaya/) and [December L2 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) place Maison Kitsuné L2-207 by VIVAIA. The comparable game fashion island lies across the return from VIVELORA and keeps its existing racks and plinths. Original folded textiles and knitted garments carry no actual brand motif. |
| L3-21 LEN | KIDFOLIA | [Takashimaya's operator L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) and [same-floor program](https://takashimaya-vn.com/giang-sinh-ron-rang-ngap-tran-niem-vui/) establish Kids21 in the children's grouping near Balabala and Miki House. Its [brand collection](https://kids21.com/collections/n-21-kids) informs older-child occasion and knitwear stock. The comparable game bay neighbors MIRUKO and BALIMIU, with unique products in its original footprint rather than claiming identical permanent storefront fixtures. |


### B1 beauty-device demos and freshwater pearls; L2 wrap tailoring and runway edit

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B1-31 BỘT | LUXI LOOP | [Lixibox's store locator](https://www.lixibox.com/stores), [Takashimaya's B1 listing](https://online.takashimaya-vn.com/c/lixibox-gio-vang-b1-23378), and [the official beauty-device line](https://www.lixibox.com/info/distributor/halio) identify the B1 concession and its small cleansing and beauty-tool assortment. The [December plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) supports the cosmetics return that the game's two distinct vanity booths share, not an equal bay number. No branch fixture photograph was required to match measured game dimensions. The game uses original device models and has no product performance or health interaction. |
| B1-16 LỤC | NACRE LUCENT | [December Takashimaya B1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) places Hảo Thiện Pearl by Miss Saigon/Efora; [operator's current Hảo Thiện collection](https://online.takashimaya-vn.com/c/hao-thien) and [freshwater strand example](https://online.takashimaya-vn.com/day-chuyen-ngoc-trai-mix-5-soi-keshi-nuoc-ngot-mau-coral-hao-thien--s250300536) support the freshwater pearl counter. The analogous game island is near CÔ SÀI THÀNH and EVORIAN leather, not a matching lease. It uses independent pearl shapes and the original four cases. |
| L2-23 BƯỞI | CLOVETTA | [December L2 current map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) places Chlo.D L2-09 on the Geox frontage with a small neighboring concession between them, and [Takashimaya's current L2 International Collection](https://takashimaya-vn.com/en/black-friday-special-offers-2/) names it separately from luxury Chloé. The game fashion bay neighbors GEOZ on the comparable compressed fashion/footwear perimeter. Original tailored shapes and colors do not reproduce an actual collection or store measurements. |
| L2-49 SEN | RUNFIELD EDIT | [Brand's exact Takashimaya branch page](https://runwayvietnam.com/pages/our-store), [current retailer listing](https://event.runwayvietnam.com/offers/) and the [December L2 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) support a Runway presentation within the same accessories and eyewear loops. The real boutique is much larger and is not shown as the game's measured layout. The game retains its existing small fashion island, racks and runway plinth, with independently designed garments and artwork. |


### B2 specialty matcha and Korean food, B1 molded footwear and L4 performance sports

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B2-09 NGỌT | NAGOLEAF MATCHA BAR | The [Saigon Centre listing](https://shopping.saigoncentre.com.vn/en/store-directory/nagocha), [brand launch listing](https://nagocha.com/links/) and [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) place Nagocha B2-K6/K7 on the same upper public arcade as the bakery return near Annam Gourmet. The open game tea island near BEARD MAMA'S and the ANNOM approach is an activity-and-circulation analogue, not a match of the numbered position. The [brand's exact-branch concept rendering](https://nagocha.com/links/assets/images/locations/hcm-saigoncentre.jpg), not an as-built photo, guides timber, tea tins, ceramic bowls and restrained graphics. The existing open island, its central screen and counters remain; no walls, stools or chain mark are added. |
| B2-13 NORI | TABBY ROLLS | The [December Takashimaya operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) places Kimbap Con Mèo between Baikohken and Tsukiji at the Food Maison approach, analogous to the game's established BAIKO KEN / TSUKOJI strip but not their exact order. The [operator-address merchant announcement](https://www.findglocal.com/VN/Unknown/100192545955146/Kitten-Gimbap---Kimbap-Con-M%C3%A8o), [branch photograph](https://ihwtest.tistory.com/entry/%ED%98%B8%EC%B9%98%EB%AF%BC-1%EA%B5%B0-%ED%83%80%EC%B9%B4%EC%8B%9C%EB%A7%88%EC%95%BC-%EB%B0%B1%ED%99%94%EC%A0%90-%EB%B6%84%EC%8B%9D%EC%A7%91-%EA%B3%A0%EC%96%91%EC%9D%B4-%EA%B9%80%EB%B0%A5Kitten-Gimbap) and [branch menu photography](https://vndeveloper.tistory.com/53) document a compact service counter, Korean noodles, rolls and tteokbokki. Keep game noodle service geometry, use original slate/red/ivory brand and the existing fascia, menus, counter and tabletop surfaces. |
| B1-34 DẤU | JELLY HOP | [Jelly Bunny’s branch locator](https://jellybunny.com/en/pages/vietnam-store), [Takashimaya's exact B1 promotion](https://takashimaya-vn.com/jelly-bunny-giam-gia-giua-mua/) and the [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) put the real shoe concession beside Melissa off the cosmetics and eyewear return. The game small fitted shoe showroom occupies a comparable cosmetics/eyewear grouping, not the actual open concession geometry. The [Siam Center display reference](https://www.siamcenter.co.th/trendupdate/Jelly-Bunny-Review/153) informs the jelly-sandal category and pastel shelving; those photographs are not asserted to be the Saigon Centre fit-out. Original lockup, multiple molded forms and colors replace generic shoes in the existing showcases. |
| L4-23 SỌC | ADISTRIDE PERFORMANCE | The [official brand-center locator](https://www.adidas.com.vn/en/stores/vietnam/ho-chi-minh-city/saigon-centre-mall-le-loi-ben-nghe-65/9990116892) confirms actual L4-23–25 and separate L3 areas, corroborated by the [mall anniversary](https://shopping.saigoncentre.com.vn/vi/dang-dien-ra/adidas-brand-center-saigon-anniversary) and [photographed reopening](https://www.brandsvietnam.com/congdong/topic/adidas-chinh-thuc-khai-truong-ngoi-nha-the-thao-tai-saigon-centre). The broad game sports bay retains its existing length, aisle and tills; an original performance lockup and separate performance colorways distinguish this upstairs division from L3 ADISTRIDE. It counts as a newly documented bay, not a newly invented parent brand. Neither art, product graphics nor actual connection geometry is copied. |


### L1 hair and home technology, sports watches, L2 golfwear and B1 hairbrushes

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| L1-28 VỌNG | DYNAIRE | [Dyson's verified Takashimaya L1 locator](https://www.dyson.vn/vi-VN/store), the [brand's photograph of the exact branch](https://dyson-h.assetsadobe2.com/is/image/content/dam/dyson/leap-petite-global/markets/vietnam/dyson-demo/store-images/HCMC-Takashimaya-2.jpg) and [December Takashimaya L1 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) establish a product-demo concession on the office-wing beauty edge. Game VỌNG is the home counter in the corresponding east-side circulation area; no geometry/lot claim. The navy surround, pale demo surfaces and independent appliances follow the function and color hierarchy, but the sign, appliance shapes and shelf graphics are original. |
| L1-31 MINUIT | TACH HOUR | [TAG Heuer’s current L1-19 branch locator](https://www.tagheuer.com/int/en/stores/vn-ho-chi-minh-boutique-tag-heuer-ho-chi-minh-saigon-center-1596841/), [the brand's illustrated June 2026 reopening release](https://saigoneer.com/explore/press-releases/29079-tag-heuer-unveils-the-next-generation-of-luxury-retail-at-saigon-centre) and [December operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) support an original sports-chronograph concession in the luxury floor circulation. The fitted game island shares the category and same-floor watch/bag arc, not the real boutique footprint or media wall. Original dial layouts, brushed-metal and timber accents fit the current glass cases and center spine; no outside access or architecture change. |
| L2-44 DẤU + | FAIRWAY LINE | [Distributor Fairliar Takashimaya 203-1](https://tamsonvn.com/fairliar/), [Takashimaya's opening notice](https://takashimaya-vn.com/en/fairliar-has-arrived/), [store-opening reportage](https://ngoisao.vnexpress.net/dan-nguoi-dep-du-khai-truong-thoi-trang-golf-fairliar-4633894.html) and the [December operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) anchor a women's golf apparel concession adjacent to Hazzys Golf and Mark & Lona. The game bay faces HAZZLE GOLF and PAR & LONA across the same small landing and keeps both its existing rails and folded display furniture. Original pleats, collars, color palette and artwork are not original-brand graphics or an exact lease copy. |
| B1-40 SÁP | WAVE BRUSH | [WetBrush Vietnam's own B1 branch and product range](https://wetbrush.vn/pages/gioi-thieu) and the [December Takashimaya map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) place the retailer between other small beauty concessions in the same cosmetics cluster as the real Lixibox. The game slim personal-care island is on the same return as LUXI LOOP and PRISM EDIT, and keeps its island and POS space. Original paddle brushes, case tones and tags; no claim of the measured footprint or actual product performance. |


### B2 pantry gifts, kaya coffee, tarts and hotpot

| Game bay | Original identity | Branch evidence and fit |
| --- | --- | --- |
| B2-08 MÈ | LEGUMI PANTRY | [Takashimaya's B2 concession catalogue](https://online.takashimaya-vn.com/c/b2-legumes), the [brand parent's locator](https://pinewood-group.com/) and the [December Takashimaya map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) confirm Légumes' dried fruit/nuts offering beside Alluvia on the Food Maison return. Game MÈ is the small pantry island on the same interpreted public approach near ALLUVERRA CACAO. The parent locator image depicts the mall exterior, not the actual kiosk fittings. Nut jars, sealed ingredient pouches and signage are originals fixed to the existing cabinet shelves and aisle footprint. |
| B2-20 ĐỒNG | VICAYA CAFÉ | The [December Takashimaya map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) lists Victory Coffee on the Food Maison café and pastry return and the [exact B2 food listing](https://www.foody.vn/ho-chi-minh/banh-mi-kaya-victory-cafe-takashimaya/thuc-don) identifies its Singapore-style kaya toast. This is the small café beside the in-game pastry arc, not an exact frontage or fixture-photo reconstruction. The game keeps its food counter and installs original kopi, kaya stacks, cup artwork and matching owned menu, visually distinct from the separate cafés on other approaches. |
| B2-33 KEM | HOKKAI SWIRL | The [December Takashimaya map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) locates Hokkaido Baked Cheese Tart on the B2 dessert return and the [mall's branch-specific soft-serve menu](https://shopping.saigoncentre.com.vn/en/happening/hokkaido-baked-cheese-tart-ra-mat-vi-kem-moi) and [branch tart launch](https://shopping.saigoncentre.com.vn/en/happening/hokkaido-baked-cheese-tart-ra-mat-banh-pho-mai-moi) corroborate both products. The game dessert/ice-cream bay preserves its counter and serving aisle; yellow sign identity, tart samples, cheese swirl and tabletop visuals are original, with no lease or exact interior copy asserted. |
| B2-40 THƠM | PEPPER BOX | [Saigon Centre Spicy Box B2-01](https://shopping.saigoncentre.com.vn/en/store-directory/spicy-box), [the exact contractor's fit-out photographs](https://www.lewuenc.com/products/spicy-box-saigon-center) and the [December operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) establish the red-accented Korean tteokbokki hotpot venue on the return by Gong Cha and Boat Noodle; THƠM follows PEARL STEEP and SKIFF SIAM in the compressed game arcade. The game stock now depicts individual tabletop hotpots, colorful side trays and behind-counter serving trays in the unchanged plan. It does not add or assert customer self-service or a working buffet mechanic, and the precise lease is not reproduced. |


### B1 charm bags, Italian leather and dress footwear

All four new shop identities are original fictional bitmap art. The December [B1 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg), existing fit, and exact same-mall sources establish the reference, not exact shop numbering or a replica of the source interiors.

| Game bay | Game identity | Reference and tenant-specific work |
| --- | --- | --- |
| B1-15 ĐÔNG | BAGAMI | [BAGA's actual Takashimaya flagship](https://bagaofficial.com/info/our-locations) has local bag designs, charm displays and personalization. The game bay is an interpreted small handbag island, not the actual flagship footprint. Coral and burgundy fixtures, handbags with small visible decorative charms and owned branding differentiate it. The game doesn't add an engraving or customization system. |
| B1-25 MER | CROMELLO | [Efora's Takashimaya locator](https://efora.vn/he-thong-cua-hang/) corroborates the Bric's & Cromia co-display on the current B1 plan. The game handbag concession in the same arcade as separate travel concession BRISCOVI interprets the structured Italian-bag half; this is not a separate real-world lease. The original wine lining, handbags with gussets and metal square catches, and consistent owned prints are not copied from a campaign. |
| B1-26 FLEUR | PAZELLE | [Pazzion's authorized Vietnamese distributor](https://thaituanonline.vn/pages/he-thong-cua-hang) lists the exact Takashimaya B1 branch. Solid dress pumps, flats, warm stone and dark plum lettering give this footwear concession its own look on the arcade near other shoe shops. No documented exact game/lease match claimed. |
| B1-33 GÓT | MELISSE ATELIER | The [Melissa exact-branch locator](https://www.melissashoes.vn/pages/store-locator), [Jelly Bunny exact-branch locator](https://jellybunny.com/en/pages/vietnam-store) and current B1 plan corroborate the two nearby molded-footwear concepts. GÓT is the B1 concession on the game approach to JELLY HOP. The look differentiates glossy molded dress heels from JELLY HOP's existing soft pastel sandals; stores retain their own floor footprints. |


### Everyday footwear, handbag design and L3 sports accessories

| Game bay | Game identity | Reference, fit, and limitations |
| --- | --- | --- |
| B1-18 DA | SABLUME | The [current December B1 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) places a multi-label Local Designer Handbag display on the accessories walkway, next to the shoe strip. A [Takashimaya branch event](https://takashimaya-vn.com/phong-cach-sac-thu/) documents Sablanca's earlier handbag/shoe offering on this floor, but the current plan does not label an independent Sablanca lease. The game bay is an independent interpretation of this handbag segment with muted stone and sage finishes and tan/cocoa petal-flap bags. The real lease and product line are not copied or asserted. |
| B1-19 DẠO | CLARROW | The [current map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B1-100.jpg) and [Takashimaya's exact B1 Clarks collection](https://takashimaya-vn.com/clarks-bst-giay-cong-so-mua-thu-dong-2023/) anchor real everyday leather footwear in the Shoes & Bags arcade. Game DẠO is a smaller island on the same interpreted branch of the B1 accessories walk, not the actual wall concession. Original lower leather shoe silhouettes with separate eyelets, laces and visible welt distinguish the game display from nearby molded heels. |
| L3-42 RỪNG | CLOUD TREK | [Takashimaya's December L3 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) marks ON in the sport and outdoor section beside the Columbia/Speedo wall. [Supersports' trail shoe page](https://supersports.com.vn/en/collections/on-running-men/products/giay-chay-bo-nam-on-cloudsoma-3mf30653144-brown) names the exact Takashimaya location and illustrates the product type. The game bay is a distinct sports shoe branch of the compressed arcade, not the map's L3-42 tenant. Original pod soles, trail shoes and pine-colored fittings are visual only; no running mechanics. |
| L3-47 NÓN | FRESH BRIM | The [current L3 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) lists Kangol in an accessory group near the Men's Wear and Sports & Outdoor circulation. [Takashimaya's branch newsletter archive](https://takashimaya-vn.com/en/danh-muc/promotions-event/page/23/) independently names the brand in a Level 3 event. NÓN is the existing game hat concession on the L3 sports walk; no separate real-world lease is inferred. Original straw look, wool buckets and baseball caps on tabletop stands are visually distinct from the existing URBAN INNING sports concession. |


### B2 pantry staples, herb gifts, Thai noodles, and L4 keepsakes

| Game bay | Game identity | Reference, fit, and limitations |
| --- | --- | --- |
| B2-34 TÚI | AGATAMI | [The exact Agata Japan Takashimaya branch](https://www.agatajapan.cafe/) sells Japanese pantry spices, dashi, noodles, soy sauce and tea as well as serving hot food. The [current B2 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) places it in Food Maison's Japanese and food-gift cluster. Game TÚI is an existing packaged-food bay rather than a cafe, so the new frontage, box stock and sauce jars depict the retail half only; no claim about exact lease or cafe service. |
| B2-35 LÁ | LỤC MIÊN | [Lục Lam's exact B2 shop](https://luclam.vn/pages/danh-sach-cua-hang), [its house description](https://gift.luclam.vn/khu-vuc/), and the [current map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) confirm herb-tea gifts on the food and gift route. The original game interpretation uses muted green-blue, pale paper, botanical tea pouches and tins; the game pantry is not the actual small concession. |
| B2-38 CAY | AZURE PEPPER | [Current B2 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) and [Takashimaya's operator list](https://takashimaya-vn.com/ngay-hoi-thanh-vien-giam-them-10-tren-tong-hoa-don-2/) identify Blue Chilli as an actual same-mall Thai venue; [branch menu photographs](https://www.foody.vn/ho-chi-minh/blue-chilli-am-thuc-thai-lan/album-thuc-don) identify Thai noodle dishes. Game CAY is the existing staffed noodles restaurant on the same public B2 dining loop, not Blue Chilli's exact aisle unit. Original cold-ink sign and warm dishes distinguish it from PEPPER BOX's red tteokbokki service and SKIFF SIAM's broth bowls. No menu mechanics or route changes. |
| L4-17 BÔNG | KEEPSAKE & JOY | [The mall's exact Memory & Love L4-K4 listing](https://shopping.saigoncentre.com.vn/en/store-directory/memory-love) states its focus on children's and personalized gifts. Game BÔNG is an existing small L4 gift-toy island. Fictional bow boxes and plush gifts retain the existing fittings and do not assert that the real shop stocks these designs or offers game personalization. Neighbor PLOP MART and the garden are unchanged. |


### L2 dial retailer, handbag collection and two fashion concepts

| Game bay | Game identity | Verified real-world reference and scope |
| --- | --- | --- |
| L2-09 BÁCH | DANH PHÚ WATCH | [Thanh Phat Watch's own contact page](https://donghothanhphat.vn/pages/lien-he), [Longines' exact L2-K4 listing](https://www.longines.com/store/id/thanh-phat-watch-saigon-center-ho-chi-minh-city-1644583) and the [December operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) identify the independent multi-label watch counter. Game BÁCH remains the existing larger watch concession in the L2 circulation loop, not the real kiosk footprint. Distinct traditional timing faces, jewelry pads and coordinated dark fronts differ from the racing-focused TACH HOUR at L1. |
| L2-10 JULES | KATIE VANE | [Official Kate Spade new arrivals at Takashimaya L2](https://takashimaya-vn.com/kate-spade-new-york-new-arrivals/) and the [December operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) identify the fashion handbag concession on the International Collection route. Game JULES interprets its structured city handbags and pale shelves in the compressed mall, not the exact lease. Handbag silhouettes and art are original. |
| L2-19 SOL | MAXELLE STUDIO | [The mall's MAX&Co. L2-34 entry](https://shopping.saigoncentre.com.vn/en/store-directory/maxco), [brand locator](https://us.maxandco.com/store/9801028) and current L2 operator map establish the exact Saigon Centre store. The interpretation uses SOL's existing womenswear fit, tailored everyday layers, crimson field and pale display materials. The game bay is not the real tenant location. |
| L2-21 CROCUS | CHERVA LINKS | [Takashimaya's L2 golf event](https://takashimaya-vn.com/en/golf-season-sale-up-to-30-off/) and current December L2 map identify the Chervò golf concession near the golf cluster. Game CROCUS is a separate sport shop interpreted in a compressed neighboring circulation branch. Its burgundy fascia, functional-hint outerwear and muted fold tables set it apart from FAIRWAY LINE and HAZZLE GOLF; the sign and clothing assets are originals. |


### L3 swim kit, running footwear and menswear alcoves

| Game bay | Game identity | Evidence and scope |
| --- | --- | --- |
| L3-28 SÓNG | WAVE TIDE | The [current December L3 directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) puts Speedo in the Takashimaya Sports & Outdoor area next to Columbia and ON. Game SÓNG is a separate existing sports bay on the way through the compressed arcade. Original swim goggles, caps, blue owned signage and controlled cooler trim give this store a swimming focus; don't treat the game lease as a survey of Speedo or redesign the approved path. |
| L3-45 GÓ | STRIDE BALANCE | [Saigon Centre’s New Balance L3-19/20 listing](https://shopping.saigoncentre.com.vn/en/store-directory/new-balance) and the operating floor plan confirm the running and lifestyle footwear unit. The game uses its existing shoe shop to interpret that retail function without asserting the same bay. Original seam contour, laces, striped side trim and chunky but differently shaped soles separate this line from CLOUD TREK's trail pods. |
| L3-48 KHÂU | VALENCOURT | [Takashimaya’s L3 Valentino Creations businesswear feature](https://takashimaya-vn.com/phong-thai-doanh-nhan/) and the official current plan identify the real menswear concession by the Men's Section. Game KHÂU is the original fashion bay on the adjacent loop; tailored tops and neutral wood in the same positions are an interpretation rather than a copy. |
| L3-49 PHẤN | FREDEROW CLUB | [Fred Perry's current exact Takashimaya shop](https://www.fredperry.com/shop-finder/hcm-takashimaya) and [operator's specific branch event](https://takashimaya-vn.com/en/fred-perry-end-of-season-sale-up-to-50-off/) corroborate the L3 location. Game PHẤN is the existing next-door apparel bay, not the real unit; its tipping-collar tees and muted ivy cabinetry make it stand apart from VALENCOURT tailoring. |


### Heritage sportswear, rosy skincare and L2 clothing

| Game bay | Game identity | Evidence and scope |
| --- | --- | --- |
| L1-21 GENT | GENT FIELD CLUB | [Takashimaya's branch introduction](https://takashimaya-vn.com/en/polo-ralph-lauren-brand-introduction/), [ACFC's actual branch listing](https://www.acfc.com.vn/blog/he-thong-cua-hang-polo-ralph-lauren.html) and [December L1 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L1-100.jpg) locate the real Polo Ralph Lauren shop inside the L1 department. Existing GENT fitted display cases, glass, approved route, physical programme seed and furniture retained; original tailored assortment and storefront are an interpretation, not a trace or lease recreation. |
| L1-41 ÉTÉ | ÉTÉ ROSELLE | [Lancôme's branch list](https://www.lancome.vn/vi_VN/dieu-kien-tham-gia.html), [brand’s beauty counter services](https://www.lancome.vn/vi_VN/page-designer/beauty-services.html) and the current L1 map confirm the beauty concession and testers. The approved ÉTÉ geometry and existing tester counters stay; use original serum testers and cosmetics directly in the game with matching mounted art. No previous external ÉTÉ GLB is installed, and this does not replicate the real store's exact location or claim skin analysis as a game feature. |
| L2-11 PHỐ | MOSCATO EDIT | [The December L2 map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) groups Moschino and Label Lab in the main fashion circuit and [Takashimaya's L2 International Collection feature](https://takashimaya-vn.com/en/hello-summer-get-voucher/) names Moschino Jeans as an active L2 concession. Game PHỐ is a separate L2 clothing bay with bright urban knit and denim looks, not the shared L2-17 lease. Existing LABEL LAG remains separate. |
| L2-52 VOAN | COPEN LOOM | The [operator’s L2 current directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/L2-100.jpg) and [International Collection offer](https://takashimaya-vn.com/en/international-collection-offers/) identify Copenhagen Delights Ladies. Game VOAN is an original light-fabric concession on an interpreted route rather than the same footprint, with sage stone, original lightweight garments and owned signage. |


### Compact luggage, tennis shoes, miniatures, and upper-floor running

| Game bay | Game identity | Evidence and scope |
| --- | --- | --- |
| B1-17 MỘC | DELSARY | [House of Luggage’s exact Takashimaya DELSEY listing](https://hol.com.vn/pages/he-thong-cua-hang) and the current [L3 operator plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) establish the actual same-mall luggage concession at L3. The smaller B1 game bay is an adapted travel counter rather than the real location. Structured original hard cases and handle, wheels and ridges differentiate it from canvas BRISCOVI and the other travel shops. |
| L2-01 LÁI | LACQUART | [Takashimaya’s own L3 sports fair](https://takashimaya-vn.com/en/sport-lifestyle-fair-sale-up-to-50/) documents K-Swiss in this building; [the brand’s tennis range](https://kswiss.com/pages/tennis) supports the court-specific footwear and fitted rail approach. LACQUART is the game's original court-footwear shop in the existing L2 shoe bay, not a permanent K-Swiss branch or another Lacoste interpretation. LACROCS L2-17 is unchanged. The original sign has neither a crocodile nor a copied real mark. |
| L3-11 VIÊN BI | TINY SHELF | [Simba distributor’s official Mini Brands Vietnam](https://www.simbatoys.vn/pages/mini-brands), [its actual Takashimaya L3 location](https://www.simbatoys.vn/pages/he-thong-ban-le-cua-simba-toys-viet-nam) and the [current map's toy cluster](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) establish a good miniature collectible reference. The game retains both approved original glass cabinets and all shelf supports. Miniature artwork and stock change only, with no capsule-machine rebuild or restored earlier cabinet patch. |
| L4-20 NHỊP | BASICS MOTION | [Saigon Centre ASICS listing](https://shopping.saigoncentre.com.vn/en/store-directory/asics) and [Phoenix’s exact L4-08 branch address](https://www.phoenixvn.com.vn/vn/?catid=3&module=system) confirm a specialist running shoe presence at L4. The smaller game shoe bay uses an original upper-floor BASICS sub-brand with different running stock, while the existing L3 BASICS stays unchanged. No actual extra branch asserted; no garden or public geometry touched. |


### Jeweler distinctions and the top-floor tea kiosk

| Game bay | Game identity | Evidence and scope |
| --- | --- | --- |
| L1-22 CÙ LAO | LỘC THỊNH | [Lộc Phúc's official historical L1 event](https://locphuc.com.vn/tin-tuc/loc-phuc-fine-jewelry-ra-mat-su-kien-mua-sam-trang-suc-tai-tttm-takashimaya) and [August 2026 move of the real concession to L2-201](https://locphuc.com.vn/tin-tuc/loc-phuc-fine-jewelry-chinh-thuc-don-chao-khong-gian-moi-tai-trung-tam-thuong-mai-takashimaya) establish the same mall’s visual and merchandising reference; game CÙ LAO is a L1 fine jewelry bay, not the newest real L2 slot. Greenstone pendants and original warm gold pieces in the existing showroom remain visually distinct. |
| L1-30 NGỌC | WORLD FACET | [Saigon Centre's official Diamond World L2-33 catalogue](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/the-gioi-kim-cuong) documents the real same-mall diamond jewelry business. Game NGỌC is an interpreted diamond display, not a L1 replica of that branch. Clear low-profile facets and dark charcoal pads with light metal differ from the pearl and gold jewelry counters. |
| L1-43 VÉRA | TERRA GEM | [The official Tierra Diamond L2-K2 listing](https://shopping.saigoncentre.com.vn/en/store-directory/tierra-diamond-jewelry) and [concession opening](https://shopping.saigoncentre.com.vn/en/happening/celebrate-the-grand-opening-of-tierra-diamond-s-new-branch-at-saigon-centre) support this jewelry island typology. VÉRA remains a compressed game L1 island with creamy ring trays and warm precious-metal motifs; game placement and branding are not literal replicas of the L2 kiosk. |
| L5-19 MỘT | MỘT TEA ATELIER | The actual [Mót herbal takeaway shop and menu](https://mothoian.vn/vi/product/) are in Hội An, not Saigon Centre. They serve as product-presentation reference for the already-fictional MỘT counter in the game L5 restaurant loop. Its existing cups, sinks and counter positions stay; new original signage and a small herb tray do not introduce the held external cup asset or imply a real branch at L5. |


### B2 tea and home cooking; two small salon interpretations

| Game bay | Game identity | Evidence and scope |
| --- | --- | --- |
| B2-07 SƯƠNG | FUKUVER TEA | [Fukujuen's actual B2 Takashimaya branch](https://global.fukujuen.com/pages/locations), [Vietnam distributor](https://yentaka.vn/fukujuen/) and current operator map corroborate Japanese green tea in Food Maison. The actual store is not next to Beard Papa's, so the game bay adapts the tea-service typology without inventing a lease for the reference brand. NAGOLEAF and PEARL STEEP stay separate. |
| B2-15 QUÊ | BẾP NHÀ QUÊ | The [operator’s B2 plan](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) identifies HOME FOOD in the B2 Food Maison restaurant strip beside Cơm Tấm Mộc; a [B2 customer directory](https://mia.vn/cam-nang-du-lich/trai-nghiem-takashimaya-saigon-centre-17379) independently lists it as dine-in. In the game QUÊ retains its restaurant use and tables. Original home-style rice and shared plates are scene design, not an asserted HOME FOOD menu; CƠM TẤM MỘT DĨA remains separate, and QUÊ is not converted into Highlands or a café. |
| B1-21 MÂY SPA | MÂY MISONG | [Takashimaya’s facial services notice](https://takashimaya-vn.com/gio-hoat-dong-quay-dich-vu/) identifies the real department’s Sulwhasoo facial service at L2, and the December L1/L2 maps support related skincare and treatment zones. This game B1 salon interprets the distinct warm palette and skincare service typology, with original display towels and jars. It is not a verified physical B1 lease and it does not implement a skin procedure. |
| L1-29 OASIS | OASIS BOTANICS | [Takashimaya’s specific service notice](https://takashimaya-vn.com/gio-hoat-dong-quay-dich-vu/) names Kiehl's in its L2 facial room while the current L1 plan shows its beauty-counter presence on that floor. The game shop remains the existing L1 salon; its mineral-green palette and practical display bottles are original. No game claim about operating beauty, booking, or health services. |


### Final two L3 sports fixtures

| Game bay | Game identity | Evidence and scope |
| --- | --- | --- |
| L3-27 SÂN | FLEXSTRIDE LAB | [Phiten Vietnam’s exact Takashimaya L3 location](https://phiten.vn/en/stores), [its actual branch launch](https://phiten.vn/news/hot-khach-moi-dac-biet-tai-su-kien-khai-truong-phiten-tai-takashimaya-08-08-2025) and the [December L3 operator map](https://takashimaya-vn.com/wp-content/uploads/2026/11/L3-100.jpg) corroborate the same-mall sports support and accessories offer. Game SÂN is the existing L3 island interpreted using original wraps and textile support accessories. No medical functionality or exact real lease claimed. |
| L3-46 NÉM | SUPERSIDE SPORT | [Supersports Vietnam's Takashimaya location, lot 3F-32](https://supersports.com.vn/en/collections/on-running-men/products/giay-chay-bo-nam-on-cloudsoma-3mf30653144-brown) and the current operator Sports & Outdoor area ground the close, multi-brand sports retail type. The fictional NÉM game store uses court and training gear in its approved fittings, without asserting the same lease, full stock, or changing the pre-existing fiction of nearby CLOUD TREK. |
