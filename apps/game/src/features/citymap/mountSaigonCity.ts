import { curbsideContacts } from "./curbsideContacts";
import { poolSpanAt } from "./cityResidencePoolShape";
import { applyDraftCrossings, nativeLttCrossings } from "./draftCrossings";
import { crossingGeometry } from "../map-editor/crosswalk";
import { mountDraftProps } from "./mountDraftProps";
import { draftPropEdits } from "./draftGameProps";
import { boardingAlleyLayout } from "../testbus/openworld/world/boardingAlleyLayout";
import { makeAlexSun } from './draftAlexSun';
import { installCoreOcclusion } from "./coreOcclusion";
import { editedRoofs } from "./streetRoofs";
import { activeSaigonMap, previewStreetHouseVariants, editDraftNativeHouses, findDraftNativePlot, mountDraftDetails, rectMatches } from './draftCityView';
import { maskDraftNativePaving } from './draftNativePaving';
import { footprintBounds, withDraftCity } from './draftCityPlan';
import { benSongConnectorFloor, hasBenSongConnector } from "./cityBenSongConnector";
import { marketWestMouth } from './cityMarketWestLinks';
import { MARKET_WEST_CURB_X } from '../testbus/openworld/world/lttMarketMouths';
import { LTT_SOUTH_LINK, LTT_WEST_JOIN_HALF_WIDTH, LTT_WEST_JOIN_Z } from "./cityLttLandmarkBypass";
import { mountThiNgheBridgeAsset } from "./cityThiNgheBridgeAsset";
import { hasThiNgheGrade, thiNgheGradeAt, thiNgheVehicleFloor, thiNgheWalkerFloor } from "./cityThiNgheGrade";
import { applyThiNgheMarkingGrade } from "./cityThiNgheGradeMesh";
import { makeLttPerimeterBoundary } from "./cityLttPerimeterLink";
import { browserFrameWork } from "../../game/world/streaming/frameWorkQueue";
import { mountCityDeadEndCaps, mountVinfastCurbHoarding, planCityDeadEndCaps, planVinfastCurbHoarding } from "./cityDeadEndHoarding";
import { createCityDisplayCars } from "./cityDisplayCars";
import { displayCarFootprint, GARAGE_DISPLAY_CARS, SHOWROOM_DISPLAY_CARS } from "./cityDisplayCarPlan";
import { showroomGlassRain, VINFAST_FLOOR_Y, VINFAST_X } from "./vinfastShowroomSite";
import { RESIDENCE_GARAGE, RESIDENCE_POOL } from "./cityResidenceAmenitiesPlan";
import { createCityAssetReveal, createCityGeometryWarmup } from "./cityAssetReveal";
import { createCityAmbientQueue } from "./cityAmbientQueue";
import { mountCityRiderHelmets } from "./cityRiderHelmets";
import { addCityWildlife } from "./cityWildlife";
import { worldDogCollision } from "./dogStaticCollision";
import { protectBitexcoJunction } from "./bitexcoJunction";
import { installSaigonDaySky } from "./saigonDaySky";
import { buildSaigonLayout } from "./cityLayoutData";
import { prepareSaigonLayout, type PreparedSaigonCity } from "./cityLayoutWorker";
import { mountCityExtraLots } from "./cityExtraLots";
import { prepareCityResidence, type mountCityResidence } from "./cityResidence";
import { createResidenceStreaming, mountResidenceSkyline } from "./cityResidenceStreaming";
import { mountApartmentClearance } from "./cityApartmentClearanceVisual";
import { disposeScene } from "../testbus/openworld/simulation/scene-kit";
import { mountVinfastShowroom } from "./cityVinfastShowroom";
import { mountVinfastStaff } from "./cityVinfastStaff";
import { mountCityShowroom } from "./cityShowroom";
import { mountCityPetrolimex } from "./cityPetrolimex";
import { layoutAuthoredStreetNameSigns, layoutStreetNameSigns, mountStreetNameSigns } from "./cityStreetNameSigns";
import { addCityLayer, resolveCityChunkMeters } from "./cityLayer";
import { useThiNgheFrontage } from "./thiNgheStreetArt/residency";
import { addCityCrosswalkVisuals, extendTrafficGraph, spawnCityVehicles } from "./cityTraffic";
import { installCityMotoTurnGuard } from "./cityMotoTurnGuard";
import { installCityTrafficRecovery } from "./cityTrafficRecovery";
import { addCityPedestrianPopulation, type CityPedestrianPopulation } from "./cityPedestrians";
import { CITY_LOCAL_SOCIAL_SITES } from "./cityAmbientBehavior";
import { streetRainRoofs } from "../testbus/openworld/world/rainRunoff";
import { courtUmbrellaShelter } from "../testbus/openworld/world/binhTayUmbrellaPlan";
import { collectNativeRainCovers } from "../testbus/openworld/world/cityRainShelterField";
import * as THREE from "three";
import type { OpenWorldEngine } from "../testbus/openworld/world/OpenWorldEngine";
import { buildCoreWorld } from "./coreWorld";
import { coreWorldBuildingFootprints } from "./coreWorldFootprints";
import { createCoreWorldAttachment, type CoreWorldAttachment } from "./coreWorldAttachment";
import { CALMETTE_FOOTPRINT_HALF_SIZE, selectGeneratedSignalSite } from "./citySignalCurb";
import { buildIntersectionSignals } from "../testbus/openworld/world/signalBuilder";
import { D32_EAST_LINK_ID,D32_PED_CROSSING_ID } from "./roadSpec";
import { CURB_HEIGHT } from "../testbus/openworld/simulation/boarding";


export interface SaigonCityOptions {
  city?: boolean;
  attachCore?: boolean;
  thiNgheArt?: boolean;
  chunkMeters?: number;
  forceHighQuality?: boolean;
  /** Isolated local capture of the High canal effect with a software renderer. */
  forceCanalReflection?: boolean;
  /** Use the same pool light palette with the cheaper shadow and reflection path. */
  lowPoolDetail?: boolean;
  coreHumans?: boolean;
  coreBaothu?: boolean;
  coreNoLife?: boolean;
  vehicles?: boolean;
  recoverAuthoredTraffic?: boolean;
  skyPresentation?: "preview" | "chapter";
  /** Critical terrain/solids are still built now; the caller starts life after exposing the restored frame. */
  resumePosition?: { x: number; y?: number; z: number };
  deferAmbient?: boolean;
  /** Keep a covered Chapter Continue responsive while parcel layout is completed. */
  deferResumeResidence?: boolean;
  wildlife?: boolean;
  onCoreError?: (error: unknown) => void;
  preparedCity?: PreparedSaigonCity;
}

function captureAuthoredLayoutSolids(engine: OpenWorldEngine, physical = false) {
  return [
      ...engine.boardingHouse.solidsGround,
      ...engine.boardingHouse.solidsUpper,
      ...(physical ? engine.street.solids : engine.street.layoutSolids),
      ...engine.districts.solids,
    ]
      .filter((solid) => solid.x1 - solid.x0 >= 3.5 && solid.z1 - solid.z0 >= 3.5)
      .map(({ x0, x1, z0, z1 }) => ({ x0, x1, z0, z1 }));
}

export function prepareSaigonCityLayout(engine: OpenWorldEngine, signal?: AbortSignal) {
  return prepareSaigonLayout(captureAuthoredLayoutSolids(engine), { signal, marketWestMouths:engine.street.marketWestMouths });
}

/** Add the same expansion to the preview or to Chapter 1's existing external room engine.
 * The caller retains all camera/input, room targets, narrative callbacks and the only render loop.
 * An engine owns one mount for its lifetime: dispose this handle immediately before its engine.
 */
export function mountSaigonCity(engine: OpenWorldEngine, options: SaigonCityOptions = {}) {
  let software = false;
  try {
    const gl = engine.renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const info = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    software = !options.forceHighQuality && (engine.cityRenderBudget==="compatibility" || /swiftshader|llvmpipe|software|mesa offscreen/i.test(info));
  } catch {
    // The base world can still use a renderer that does not expose diagnostics.
  }

  const previousLightBalance = engine.atmosphere.useSaigonLightBalance;
  engine.atmosphere.useSaigonLightBalance = true;
  const root = new THREE.Group();
  root.name = "saigon-city-expansion";
  engine.outdoorRoot.add(root);
  const previousBounds = engine.cityBounds;
  const previousCityEdgePavement = engine.cityEdgePavement;
  const previousSolids = engine.citySolids;
  const previousStructure = engine.cityStructure;
  const previousDisplaySeatAt = engine.cityDisplaySeatAt;
  const previousOpenWater = engine.rainOnOpenWater;
  const previousCityPedestrianGround=engine.cityPedestrianGround;
  let residence: ReturnType<typeof mountCityResidence> | undefined;
  let cancelResidenceBuild: (()=>void) | undefined;
  let residenceStream: ReturnType<typeof createResidenceStreaming> | undefined;
  let residenceBuildMs = 0;
  let residenceMaxBuildSliceMs = 0;
  let residenceSkyline: ReturnType<typeof mountResidenceSkyline> | undefined;
  let residenceDetail: THREE.Group | undefined;
  let garageDisplay: THREE.Object3D | undefined;
  const legacySkyline = engine.scene.getObjectByName("hcmc-skyline-horizon");
  const skylineParent = legacySkyline?.parent;
  let restoreDaySky: (() => void) | undefined;
  const coreAttachment: CoreWorldAttachment = createCoreWorldAttachment(root);
  let cityPopulation: CityPedestrianPopulation | null = null;
  let wildlife: ReturnType<typeof addCityWildlife> | null = null;
  let petrolimex: ReturnType<typeof mountCityPetrolimex> = null;
  let vinfast: ReturnType<typeof mountVinfastShowroom> | null = null;
  let vinfastStaff: ReturnType<typeof mountVinfastStaff> | null = null;
  let riderHelmets: ReturnType<typeof mountCityRiderHelmets> | null = null;
  let restoreLeashCollisions: (() => void) | undefined;
  let restoreMotoTurnGuard: (() => void) | undefined;
  let restoreTrafficRecovery: (() => void) | undefined;
  let restoreBridgeVehicleFloor: (() => void) | undefined;
  let showroom: ReturnType<typeof mountCityShowroom> = null;
  let cityCrosswalks: THREE.Group | null = null;
  let cancelled = false;
  let lttWestMouthOpen=false;
  const ambientQueue = options.deferAmbient || options.resumePosition ? createCityAmbientQueue() : null;
  // Own this per WebGL context/mount. Never hold a staged GLB across route disposal.
  const geometryWarmup = createCityGeometryWarmup(engine.renderer);
  const assetReveal = createCityAssetReveal({
    contextLost: () => engine.renderer.getContext().isContextLost(),
    texture: texture => engine.renderer.initTexture(texture),
    geometry: engine.renderAttributionEnabled ? geometry => {
      const finish = engine.startGeometryRenderAttribution();
      try { geometryWarmup.upload(geometry); } finally { finish?.(); }
    } : geometryWarmup.upload,
    programs: object => engine.warmStreamedPrograms(object),
  });
  const displayCars = createCityDisplayCars(assetReveal.stage);
  engine.cityDisplaySeatAt = displayCars.seatAt;
  let unregisterDisplayCars: ((spot: typeof SHOWROOM_DISPLAY_CARS[number]) => () => void) | undefined;
  let trafficStaticsReady = false;
  const updateTrafficStatics = () => engine.traffic.setStaticObstacles(engine.citySolids.map((solid, index) => ({
    id: `saigon-city-solid:${index}`, x0: solid.x0, x1: solid.x1, z0: solid.z0, z1: solid.z1,
  })));
  const mountAmbient = (task: () => void) => {
    if (ambientQueue) ambientQueue.add(task);
    else task();
  };

  let stopOcclusion: (() => void) | undefined;
  let stopBuildingAssets: (() => void) | undefined;
  let stopBroadleaf: (() => void) | undefined;
  let disposeCanalReflection: (() => void) | undefined;
  let stopMetroAsset: (() => void) | undefined;
  let thiNgheBridge: ReturnType<typeof mountThiNgheBridgeAsset>;
  let stopDraftReview:(()=>void)|undefined;
  function dispose() {
    if (cancelled) return;
    cancelled = true;
    stopDraftReview?.();
    engine.rainOnOpenWater = previousOpenWater;
    engine.atmosphere.setStreetLighting();
    engine.atmosphere.setCityRainCovers([]);
    engine.traffic.audio.setRainSurroundings(0, 0);
    engine.traffic.audio.setRainOnGlass(0);
    if(lttWestMouthOpen)engine.districts.setLttRiversideWestMouth?.(false);
    ambientQueue?.dispose();
    stopBuildingAssets?.();
    stopMetroAsset?.();
    stopBroadleaf?.();
    disposeCanalReflection?.();
    thiNgheBridge?.dispose();
    displayCars.dispose();
    assetReveal.dispose();
    geometryWarmup.dispose();
    petrolimex?.dispose();
    showroom?.dispose();
    riderHelmets?.dispose();
    vinfast?.dispose();
    vinfastStaff?.dispose();
    residenceStream?.dispose();
    cancelResidenceBuild?.();
    residence?.dispose();
    // Hidden detail is detached so even Three's matrix traversal skips it.
    // Attach for unified disposal (the district owns these resources on scene exit).
    if (residenceDetail && !residenceDetail.parent) root.add(residenceDetail);
    // Wildlife wraps traffic.step after city traffic adapters; unwind in reverse order.
    restoreLeashCollisions?.();
    wildlife?.dispose();
    restoreTrafficRecovery?.();
    restoreMotoTurnGuard?.();
    restoreBridgeVehicleFloor?.();
    cityPopulation?.dispose();
    stopOcclusion?.();
    coreAttachment.dispose();
    root.removeFromParent();
    disposeScene(root);
    root.clear();
    engine.cityBounds = previousBounds;
    engine.cityEdgePavement = previousCityEdgePavement;
    engine.citySolids = previousSolids;
    engine.cityStructure = previousStructure;
    engine.cityDisplaySeatAt = previousDisplaySeatAt;
    engine.cityPedestrianGround=previousCityPedestrianGround;
    engine.districts.setBenSongSouthMouth?.(false);
    if (legacySkyline && skylineParent && !legacySkyline.parent) skylineParent.add(legacySkyline);
    restoreDaySky?.();
    engine.atmosphere.useSaigonLightBalance = previousLightBalance;
  }

  try {
    const t0 = performance.now();
    restoreDaySky = installSaigonDaySky(engine.atmosphere.skyMesh, undefined, options.skyPresentation,
      engine.atmosphere.state, () => engine.exteriorExposure);
    // The nine walkable bounds do not include every hand-built solid. Feed actual engine
    // colliders into generation as well as road rendering so no procedural building is placed
    // over an existing district façade, street solid, or the boarding house.
    const originalCity = options.preparedCity?.city ?? buildSaigonLayout(captureAuthoredLayoutSolids(engine),undefined,engine.street.marketWestMouths);
    const review=options.city===false ? undefined : activeSaigonMap();
    const layout=review&&withDraftCity(originalCity,review);
    const city=layout?.city??originalCity;
    const isBridge=!!review && hasThiNgheGrade(city);
    const houseRoofs=review?editedRoofs(review,isBridge?thiNgheGradeAt:()=>0,previewStreetHouseVariants()):[];
    const nativeRoots=[engine.street.environment,engine.districts.root];
    const native=review&&editDraftNativeHouses(nativeRoots,review);
    const nativePaving=review&&maskDraftNativePaving(nativeRoots,review);
    let draftDetails:ReturnType<typeof mountDraftDetails>|undefined;
    let draftProps:ReturnType<typeof mountDraftProps>|undefined;
    let alexSun:ReturnType<typeof makeAlexSun>|undefined, alexAssetsReady=false;
    stopDraftReview=()=>{draftDetails?.stop();alexSun?.dispose();nativePaving?.dispose();native?.dispose();};
    const nativeSolidRestores:(()=>void)[]=[];
    if(native){
      const groundChanges = new Map<(typeof engine.street.solids)[number], (typeof engine.street.solids)[number] | null>();
      for(const list of [engine.street.solids,engine.districts.solids]){
        const backup=[...list];let changed=false;
        for(let i=list.length-1;i>=0;i--){
          const patch=native.patches.find(p=>rectMatches(list[i],p.old));if(!patch)continue;
          changed=true;
          const next = patch.next ? {...list[i],...patch.next} : null;
          groundChanges.set(list[i],next);
          if(next)list[i]=next;else list.splice(i,1);
        }
        if(changed)nativeSolidRestores.push(()=>list.splice(0,list.length,...backup));
      }
      const restoreGround = engine.patchAuthoredGround(groundChanges);
      const stop=stopDraftReview;
      stopDraftReview=()=>{restoreGround();nativeSolidRestores.forEach(fn=>fn());stop();};
    }
    // Only generation uses the original reservations. Rendering/traffic use current physical façades.
    const mapSolidRects = captureAuthoredLayoutSolids(engine, true);
    const coreEnabled = Boolean(city.core.streetId && options.attachCore !== false);
    const coreLots=coreEnabled?coreWorldBuildingFootprints(city.core.x,city.core.z):[];
    const coreReviewPlots=coreLots.map(f=>review&&findDraftNativePlot(f));
    // Update the footprint and the actual core house placement together.
    const coreFootprints=coreLots.flatMap((r,i)=>{
      const e=coreReviewPlots[i];
      return !e?[r]:e.after?[footprintBounds(e.after.points)]:[];
    });
    const protectedSolidRects = [...mapSolidRects,...coreFootprints];
    const cityEnabled = options.city !== false;
    const editedCrosswalks=new Set(review?.edits.filter(e=>e.before?.kind==="crosswalk").map(e=>e.id.slice("crosswalk:".length)));
    const authoredTrafficEdges = options.recoverAuthoredTraffic ? [...engine.traffic.graph.edges.keys()] : undefined;
    let plannedExtension:ReturnType<typeof extendTrafficGraph>|undefined;
    const protectedJunctions=new Set([D32_PED_CROSSING_ID]);
    const receivers = new Set<THREE.Material>();
    const nearbyRoofs = [
      ...collectNativeRainCovers([...nativeRoots, engine.boardingHouse.root], receivers),
      ...CITY_LOCAL_SOCIAL_SITES.map(({ roof }) => ({...roof, roofY: 2.63})),
    ];
    const layer = cityEnabled
      ? addCityLayer(engine.scene, city, {
          software,
          nearbyRoofs: [
            ...nearbyRoofs,
            ...streetRainRoofs, // Rain already includes these. Only project the shadows here.
            ...engine.districts.choLon.rainRoofs.map(r => ({...r, roofY: r.eave})),
          ],
          nativeShade: {
            buildings: [...engine.street.streetBuildings, ...engine.districts.shadeWalls, ...engine.boardingHouse.shadeWalls, ...houseRoofs],
            eaves: engine.street.eaves,
            crowns: engine.street.streetCrowns, leafTexture: engine.street.leafTexture, receivers, facadeReceivers: engine.street.facadeReceivers,
            canopyReceivers: engine.street.canopyReceivers,
            streetSources: [
              ...engine.street.streetSources, ...engine.districts.streetSources,
              ...engine.boardingHouse.lightSpecs
                .filter(lamp => lamp.y < 4 && lamp.y > 1 && lamp.viewZone)
                .map(({ x, y, z, viewZone }) => ({ x, height: y, z, output: software ? .55 : .27, bounds: viewZone })),
            ],
            vehicles: () => engine.traffic.vehicles, film: () => engine.atmosphere.state.waterFilm,
          },
          shadowMapsEnabled: () => engine.renderer.shadowMap.enabled,
          currentWeather: () => engine.atmosphere.state,
          chunkMeters: resolveCityChunkMeters(options.chunkMeters),
          parent: root,
          protectedSolidRects,
          districtSolids: engine.districts.solids,
          coreAttached: coreEnabled,
          draftPavement:review?.pavement,
          draftProps:review,
          prepareCrossings(surface){
            const graph=engine.traffic.graph;
            plannedExtension=extendTrafficGraph(graph,city,{near:{x:0,z:-60},hasAsphalt:surface.onSurface,
              hasSidewalk:(x,z)=>surface.onSurface(x,z,"sidewalk")});
            const d32Name=city.streets.find(st=>st.id===D32_EAST_LINK_ID)?.name;
            const bus=plannedExtension.bus06Connector;
            if(bus)protectedJunctions.add(bus.approachNodeId);
            for(const id of plannedExtension.edgeIds){
              const edge=graph.edges.get(id);
              if(edge&&(edge.streetName===d32Name||bus?.cityEdgeIds.includes(id)||bus?.edgeIds.includes(id))){
                protectedJunctions.add(edge.fromNode);protectedJunctions.add(edge.toNode);
              }
            }
            if(review)applyDraftCrossings(graph,review);
            const generated=plannedExtension.crosswalkIds.flatMap(id=>{
              const crossing=graph.crosswalks.get(id);
              return crossing&&!editedCrosswalks.has(id)&&!protectedJunctions.has(crossing.intersectionId)?[crossing]:[];
            });
            if(!review)return generated;
            const authored=new Map(nativeLttCrossings(graph).map(f=>[f.id,f]));
            for(const {after} of review.edits)if(after?.kind==="crosswalk")authored.set(after.id,after);
            return [...generated,...crossingGeometry([...authored.values()])];
          },
          reserveVinfastShowroom: true,
          useCityGardenTower: Boolean(review),
          stageAsset: assetReveal.stage,
          // Start from a bounded High rollout; lowering the Chapter preset turns off
          // the finish at once through the existing live graphics policy.
          thiNgheAlleyFinish: software ? false : () => engine.canalReflectionsHigh,
          canReflectCanal: () => engine.canalReflectionsHigh || options.forceCanalReflection === true,
          canalReflectionCamera: engine.camera,
          missionHouses: true,
          thiNgheArt: useThiNgheFrontage(software, options.thiNgheArt),
          onRescueHouseMounted: ({x0,x1,z0,z1}) => {
            if (cancelled) return;
            engine.citySolids.push({x0,x1,z0,z1});
            if (trafficStaticsReady) updateTrafficStatics();
          },
          nativeBroadleaf: engine.street.nativeBroadleaf,
          nativeMissionLots: [...engine.street.nativeMissionLots, ...engine.districts.routeHouseLots
            .filter(({ slot }) => native?.matched.has(slot.building.id))],
          onParkPropMounted: (footprint) => { if (!cancelled) engine.citySolids.push(footprint); },
        })
      : {
          surface: null,
          streetCrossingClearance:undefined,
          vinfastSiteReady: false,
          streetLighting: undefined,
          crossingPaint: undefined,
          foliageAt: () => 0,
          rejectedUtilitySites: [],
          medianSolids: [],
          poleSolids: [],
          furniturePlacementBounds: [],
          pedestrianAwnings: [],
          medianSegments: 0,
          medianLengthM: 0,
          chunks: 0,
          trees: 0,
          corridorTrees: 0,
          furnitureModels: 0,
          wind: null,
          lightSpecs: [],
          draftMovedTrees: new Map<string,number>(),
          update() {},
        };
    engine.atmosphere.setCityRainCovers([
      ...layer.pedestrianAwnings,
      ...nearbyRoofs,
      ...houseRoofs.map(({heightM,...rect})=>({...rect,roofY:heightM})),
    ]);
    layer.streetLighting?.addPlantings(engine.districts.shadePlantings);
    engine.atmosphere.setStreetLighting(layer.streetLighting);
    const market = engine.districts.choLon;
    layer.streetLighting?.addFixtures([...market.groundContacts, ...engine.districts.pavementContacts]);
    const updateParking = layer.streetLighting && curbsideContacts(engine.street.parkedBays,layer.streetLighting);
    updateParking?.();
    let umbrellaShade = false;
    if ("disposeBuildingAssets" in layer) stopBuildingAssets = layer.disposeBuildingAssets;
    if ("disposeMetroAsset" in layer) stopMetroAsset = layer.disposeMetroAsset;
    if ("disposeBroadleaf" in layer) stopBroadleaf = layer.disposeBroadleaf;
    if ("disposeCanalReflection" in layer) disposeCanalReflection = layer.disposeCanalReflection;
    layer.update(
      options.resumePosition?.x ?? engine.camera.position.x,
      options.resumePosition?.z ?? engine.camera.position.z,
      engine.atmosphere.state.nightFactor,
      engine.atmosphere.state.wetness,
      0, engine.atmosphere.state.rainIntensity, engine.atmosphere.sunDir,
    );
    // Vòng chân trời giả của map chuẩn (11 cụm tháp tối + tấm nền 880 m) thay cho thành phố ở
    // phía xa khi map đứng một mình ở `/testbus`. Ở đây thành phố thật đã có, để nguyên thì mười
    // một khối đen mọc giữa phố (đúng lỗi đã thấy trong ảnh kiểm tra của `/saigon` bản cũ).
    if (cityEnabled) {
      legacySkyline?.removeFromParent();
      // MỞ KHOÁ BIÊN GIỚI: map chuẩn chỉ cho đi trong 9 vùng dựng tay, bước ra là bị đẩy lại.
      // Nhà và dải phân cách cao đều thành vật cản trong cùng collision pass của engine.
      engine.cityBounds = { x0: city.frame.x0, x1: city.frame.x1, z0: city.frame.z0, z1: city.frame.z1 };
      engine.cityEdgePavement = layer.surface ? makeLttPerimeterBoundary(city,layer.surface) : undefined;
      const buildingSolids = city.buildings
        .filter((b) => !b.walkable)
        .map((b) => ({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }));
      engine.citySolids = [
        ...buildingSolids,
        ...mapSolidRects,
        ...(coreEnabled ? protectedSolidRects.slice(mapSolidRects.length) : []),
        ...layer.medianSolids,
        ...layer.poleSolids,
      ];
      engine.indexCityBuildingSolids(buildingSolids.length);
    }
    if(review && layer.surface){
      if(new URLSearchParams(location.search).get("alexSun")!=="0"){
        alexSun=makeAlexSun(engine.renderer,()=>engine.atmosphere.sunDir,()=>engine.atmosphere.skyMat.uniforms.uCloudCover.value);
      }
      draftDetails=mountDraftDetails(root,review,(x,z)=>isBridge?thiNgheGradeAt(x,z):0,{city,night:()=>engine.atmosphere.state.nightFactor,sun:alexSun});
      const ground=(x:number,z:number)=>(isBridge?thiNgheGradeAt(x,z):0)+
        (layer.surface?.onSurface(x,z,"sidewalk") || (!layer.surface?.onSurface(x,z) && x>=0 && x<5) ? CURB_HEIGHT : 0);
      draftDetails.bindStreet(layer);
      draftProps=mountDraftProps(root,review,ground,software,layer.draftMovedTrees,layer.surface,
        [...city.buildings.filter(b=>!b.walkable),...protectedSolidRects,...draftDetails.solids]);
      layer.streetLighting?.addPlantings(draftProps.shadePlantings);
      engine.citySolids.push(...draftDetails.solids,...draftProps.solids);
      const info={edits:review.editCount,overlaps:review.conflicts.length,
        pavement:review.pavement.length,parcelAndStreetIds:[...(layout?.found??[])],
        nativeIds:[...(native?.matched??[])],corePlannedIds:coreReviewPlots.flatMap(e=>e?[e.id]:[]),maskedMeshes:nativePaving?.count??0,
        propIds:draftProps.applied, unsupportedPropIds:draftProps.unsupported, failedPropIds:draftProps.failed,
        nativePropIds:engine.street.draftSignIds, preservedTrees:[...layer.draftMovedTrees.keys()],
        removedPropIds:[...draftPropEdits(review).values()].filter(e=>e.before && !e.after).map(e=>e.id),
        loadedHouseIds:draftDetails.loaded,failedHouseIds:draftDetails.failed,visualHouseModels:draftDetails.visualModels,ready:false,alexSun:()=>alexSun?.stats(),previewAlexSun:(v:boolean)=>alexSun?.setPreview(v)};
      void draftDetails.ready.then(()=>{alexAssetsReady=true;});
      void Promise.all([draftDetails.ready,draftProps.ready,engine.street.draftSignsReady]).then(()=>{
        for (const e of draftPropEdits(review).values()) {
          if (e.after?.propKind === "sign" && e.id.startsWith("base:prop:ltt-native:sign:4.85000:") &&
              !info.nativePropIds.includes(e.id)) info.failedPropIds.push(e.id);
          if (e.after?.propKind === "alley-wall" && boardingAlleyLayout(review) &&
              !info.unsupportedPropIds.includes(e.id)) info.nativePropIds.push(e.id);
        }
        info.ready=true;
      });
      Object.assign(window,{__scammazeDraftReview:info});
      const fallback=engine.cityPedestrianGround;
      engine.cityPedestrianGround=(x,z)=>layer.surface?.onSurface(x,z,'sidewalk')
        ? CURB_HEIGHT+(isBridge?thiNgheGradeAt(x,z):0):layer.surface?.onSurface(x,z)
        ?(isBridge?thiNgheGradeAt(x,z):0):fallback?.(x,z);
    }
    lttWestMouthOpen=cityEnabled && !!layer.surface &&
      plannedExtension?.corridorStreetIds.includes(LTT_SOUTH_LINK)===true &&
      plannedExtension.edgeIds.some(id=>engine.traffic.graph.edges.get(id)?.toNode==="J_LTT_VH");
    engine.districts.setLttRiversideWestMouth?.(lttWestMouthOpen);
    const benSongOpen=cityEnabled&&!!layer.surface&&hasBenSongConnector(city.streets);
    engine.districts.setBenSongSouthMouth?.(benSongOpen);
    const bridgeGrade=cityEnabled && !!layer.surface && hasThiNgheGrade(city);
    if (cityEnabled) {
      const pools = city.apartmentClearance ? [RESIDENCE_POOL.main, RESIDENCE_POOL.kids] : [];
      engine.rainOnOpenWater = (x, z) => {
        for (const p of pools) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) {
          const [west, east] = poolSpanAt(p, z);
          if (x > west && x < east) return true;
        }
        return city.water.some(w => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1)
          && !city.decks.some(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1);
      };
    }
    if(bridgeGrade)restoreBridgeVehicleFloor=engine.traffic.installVisualRoadFloor(thiNgheVehicleFloor);
    const npcBridgeGround=bridgeGrade&&layer.surface ? ((surface)=>(x:number,z:number)=>
      thiNgheWalkerFloor(surface,x,z,undefined,false))(layer.surface) : undefined;
    const marketMouths=cityEnabled ? city.streets.flatMap(s=>{const m=marketWestMouth(s);return m?[m]:[];}) : [];
    if((layer.streetCrossingClearance||engine.cityEdgePavement||bridgeGrade||lttWestMouthOpen||benSongOpen||marketMouths.length)&&layer.surface){
      const crossings=layer.streetCrossingClearance,surface=layer.surface;
      engine.cityPedestrianGround=(x,z)=>{
        const ramp=crossings?.rampAt(x,z);
        if(review&&ramp===undefined&&!crossings?.onCrossing(x,z)){
          if(surface.onSurface(x,z,"sidewalk"))return CURB_HEIGHT+(bridgeGrade?thiNgheGradeAt(x,z):0);
          if(surface.onSurface(x,z))return bridgeGrade?thiNgheGradeAt(x,z):0;
        }
        const lift=bridgeGrade?thiNgheGradeAt(x,z):0;
        if(ramp!==undefined)return ramp*CURB_HEIGHT+lift;
        if(crossings?.onCrossing(x,z)&&surface.onSurface(x,z))return lift;
        if(lttWestMouthOpen && x>=-100 && x<=-12.8 &&
            Math.abs(z-LTT_WEST_JOIN_Z)<LTT_WEST_JOIN_HALF_WIDTH && surface.onSurface(x,z))return 0;
        if(x>=-100&&x<=MARKET_WEST_CURB_X&&marketMouths.some(m=>Math.abs(z-m.z)<m.widthM/2)&&surface.onSurface(x,z))return 0;
        const benSongGround=benSongOpen?benSongConnectorFloor(surface.onSurface,x,z,CURB_HEIGHT):undefined;
        if(benSongGround!==undefined)return benSongGround;
        if(engine.cityEdgePavement?.(x,z))return surface.onSurface(x,z,"sidewalk")?CURB_HEIGHT:0;
        const previous=previousCityPedestrianGround?.(x,z);
        return (bridgeGrade?thiNgheWalkerFloor(surface,x,z,previous):undefined)??previous;
      };
    }
    if (layer.surface) {
      thiNgheBridge=mountThiNgheBridgeAsset(root,city,assetReveal.stage,software);
      const bridgeApproach=options.resumePosition ?? engine.camera.position;
      thiNgheBridge?.update(bridgeApproach.x,bridgeApproach.z);
      const registerLotSolid = (rect: { x0:number; x1:number; z0:number; z1:number }) => {
        if (!cancelled) engine.citySolids.push(rect);
        return () => {
          const i=engine.citySolids.indexOf(rect);
          if(i>=0)engine.citySolids.splice(i,1);
        };
      };
      petrolimex = mountCityPetrolimex(root, city, layer.surface, software, protectedSolidRects, registerLotSolid,{
        traffic:engine.traffic,trafficParent:engine.outdoorRoot,player:()=>engine.feet,solids:()=>engine.citySolids,onSurface:layer.surface.onSurface,
      });
      if (layer.vinfastSiteReady) {
        unregisterDisplayCars = spot => registerLotSolid(displayCarFootprint(spot));
        vinfast = mountVinfastShowroom(root, software, registerLotSolid, assetReveal.stage);
        if (!ambientQueue) vinfastStaff = mountVinfastStaff(root, layer.surface, software);
      }
      showroom = mountCityShowroom(root, city, layer.surface, software, protectedSolidRects, registerLotSolid, assetReveal.stage);
      mountCityExtraLots(root, city, layer.surface, software, registerLotSolid, engine.streetFleet);
      const deadEndCaps=planCityDeadEndCaps(city,layer.surface,mapSolidRects);
      mountCityDeadEndCaps(root,deadEndCaps,software,registerLotSolid);
      if (showroom && !deadEndCaps.some(cap=>cap.id==="long-q9-highlands-spur")) {
        const curbFence=planVinfastCurbHoarding(city,layer.surface,engine.traffic.graph.edges.values());
        if(curbFence) { mountVinfastCurbHoarding(root,curbFence,software); registerLotSolid(curbFence); }
      }
      if (city.apartmentClearance) {
        mountApartmentClearance(root, city.apartmentClearance, software, registerLotSolid, false);
        const parcel = city.apartmentClearance.parcel;
        const skyline = mountResidenceSkyline(root);
        residenceSkyline = skyline;
        skyline.setNight(engine.atmosphere.state.nightFactor);
        const detail = new THREE.Group();
        detail.name = "residence-detail-tier";
        residenceDetail = detail;
        const pendingResidenceSolids: {x0:number;x1:number;z0:number;z1:number}[]=[];
        const residenceWork=prepareCityResidence(detail,parcel,software,r=>pendingResidenceSolids.push(r),assetReveal.stage,options.lowPoolDetail);
        cancelResidenceBuild=()=>residenceWork.return(undefined as never);
        const buildResidenceStep=()=>{
          const started=performance.now();
          const next=residenceWork.next();
          const elapsed=performance.now()-started;
          residenceBuildMs+=elapsed;
          residenceMaxBuildSliceMs=Math.max(residenceMaxBuildSliceMs,elapsed);
          if(!next.done)return false;
          residence=next.value;
          garageDisplay=detail.getObjectByName("residence-basement-b1");
          cancelResidenceBuild=undefined;
          for(const solid of pendingResidenceSolids)registerLotSolid(solid);
          pendingResidenceSolids.length=0;
          engine.cityStructure=residence.hooks;
          if(trafficStaticsReady)updateTrafficStatics();
          return true;
        };
        residenceStream = createResidenceStreaming({
          parcel,
          // Residence build slices share the scene-wide preparation budget with texture uploads
          // and ordinary chunk hydration; earlier prefetch cannot start a second queue per frame.
          schedule: (task, urgent) => browserFrameWork.enqueue("hydrate",task,urgent),
          // A direct spawn or doorway reached before prefetch ended must still have collision before entry.
          build: () => { while(!buildResidenceStep()) { /* complete during critical preparation */ } },
          buildStep: buildResidenceStep,
          showDetail: (visible) => {
            skyline.root.visible = !visible;
            if (visible) root.add(detail);
            else detail.removeFromParent();
            engine.renderer.shadowMap.needsUpdate = true;
          },
        });
        // A saved pose inside the parcel needs the real layout before validation.
        const entry = options.resumePosition ?? engine.feet;
        if (!options.deferResumeResidence) residenceStream.prepare(entry.x, entry.z);
      }
    }
    const cityBuildingSolidCount = cityEnabled ? city.buildings.filter((b) => !b.walkable).length : 0;
    engine.renderer.shadowMap.needsUpdate = true;


    // Cắm lại khu phố đang chơi được của game vào đúng khoảng đất `city.core` đã chừa sẵn.
    // `onWorldReady` cho phần nhà/đường hiện ra sớm; người, xe và props hoàn thiện sau đó.
    if (coreEnabled) {
      const coreBuildStarted = performance.now();
      const attachment = coreAttachment;
      void buildCoreWorld(city.core.x, city.core.z, {
        // The Chapter host can change its shadow budget after mounting.
        shadowProxies: options.skyPresentation === "chapter" || engine.renderer.shadowMap.enabled,
        streetFleet: engine.streetFleet,
        adjustLot:review?index=>{
          const e=coreReviewPlots[index];if(!e)return undefined;
          if(!e.after)return null;
          const old=coreLots[index],next=footprintBounds(e.after.points);
          return {dx:(next.x0+next.x1-old.x0-old.x1)/2,dz:(next.z0+next.z1-old.z0-old.z1)/2};
        }:undefined,
        onWorldReady: (root) => {
          attachment?.attachRoot(root);
          if (!cancelled) engine.renderer.shadowMap.needsUpdate = true;
        },
        humans: options.coreHumans === true,
        modelsOnly: true,
        baothu: options.coreBaothu === true,
        nolife: options.coreNoLife === true,
      })
        .then((world) => {
          if (cancelled || !attachment) {
            world.dispose();
            return;
          }
          attachment.attachWorld(world);
          if (engine.street.opaqueMasses?.length) {
            stopOcclusion = installCoreOcclusion(engine.scene,engine.camera,world.root,engine.street.opaqueMasses);
          }
          if (engine) engine.renderer.shadowMap.needsUpdate = true;
          console.info(
            "[saigon] khu phố gốc dựng trong",
            Math.round(performance.now() - coreBuildStarted),
            "ms ·",
            world.houses.length,
            "nhà ·",
            world.loaded.props,
            "props",
          );
        })
        .catch((err) => {
          if (cancelled) return;
          console.error("[saigon] khu phố gốc không dựng được", err);
          options.onCoreError?.(err);
        });
    }

    // Giao thông thành phố đi vào **cùng** bộ mô phỏng của engine: cùng đèn, cùng luật, cùng
    // hàng đợi ACC/IDM+ — không phải một vòng lặp xe thứ hai.
    const extension = plannedExtension ?? {
          corridors: 0,
          corridorStreetIds: [],
          edgeIds: [],
          intersectionIds: [],
          signalizedIntersectionIds: [],
          crosswalkIds: [],
          bus06Connector: null,
          d32Connector: null,
        };
    if (cityEnabled) protectBitexcoJunction(engine.traffic);
    const registeredCitySignals = engine.traffic.registerCityIntersections(extension.intersectionIds);
    if (registeredCitySignals !== extension.signalizedIntersectionIds.length) {
      console.warn("[saigon] một số nút đèn thành phố không đăng ký được", registeredCitySignals, extension.signalizedIntersectionIds.length);
    }
    const citySignalSolids: Array<{ x0: number; x1: number; z0: number; z1: number }> = [];
    const citySignals = extension.signalizedIntersectionIds.length
      ? buildIntersectionSignals({
          graph: engine.traffic.graph,
          trafficMgr: engine.traffic,
          intersectionIds: extension.signalizedIntersectionIds,
          // A 3–3.5 m directional carriageway fits one real lane. Keep the
          // traffic simulator's narrower vehicle offsets unchanged.
          singleLaneMast: (a) => {
            const width = engine.traffic.graph.edges.get(a.edgeId)?.width;
            return width !== undefined && width <= 3.5;
          },
          streamer: engine.streamer,
          solids: citySignalSolids,
          curbHeight: CURB_HEIGHT,
          parent: root,
        })
      : null;
    // Only generated signal bases use the procedural pavement to resolve placement
    // against this district's actual sidewalk and no-build road reservations.
    if (citySignals && layer.surface) {
      const surface = layer.surface;
      const safeSignals: typeof citySignalSolids = [];
      for (const [index, approach] of citySignals.approaches.entries()) {
        const original = citySignals.poles[index];
        const pole = citySignals.groups.get(approach.intersectionId)?.getObjectByName(`signal-${approach.edgeId}`);
        if (!pole || !original) continue;
        const canPlace = (x: number, z: number, radius: number): boolean => {
          const foot = { x0: x - radius, x1: x + radius, z0: z - radius, z1: z + radius };
          if (!surface.onSidewalkFootprint(foot) || surface.intersectsReservation(foot)) return false;
          if(!protectedJunctions.has(approach.intersectionId)&&layer.streetCrossingClearance?.hitsLanding(foot)) return false;
          if (engine.citySolids.some((r) => foot.x0 < r.x1 && foot.x1 > r.x0 && foot.z0 < r.z1 && foot.z1 > r.z0)) return false;
          if (safeSignals.some((r) => Math.hypot(x - (r.x0+r.x1)/2, z - (r.z0+r.z1)/2) < 1.2)) return false;
          return true;
        };
        const site = selectGeneratedSignalSite(engine.traffic.graph, approach, original, canPlace);
        if (!site) {
          pole.removeFromParent();
          continue;
        }
        const { x, z, out, radius } = site;
        pole.position.x = x;
        pole.position.z = z;
        // The GLB attaches asynchronously. Keep the heads over the same lanes
        // even when the pole moves sideways towards the actual curb.
        approach.armLength += out;
        approach.laneCentres = approach.laneCentres.map((lane) => lane + out);
        approach.compactFooting = radius === CALMETTE_FOOTPRINT_HALF_SIZE;
        safeSignals.push({ x0: x - radius, x1: x + radius, z0: z - radius, z1: z + radius });
      }
      citySignalSolids.splice(0, citySignalSolids.length, ...safeSignals);
    }
    engine.citySolids.push(...citySignalSolids);
    const authoredStreetSigns = cityEnabled
      ? layoutAuthoredStreetNameSigns(engine.traffic.graph, engine.districts.isWalkableSidewalk,
        [...engine.street.solids, ...engine.districts.solids, ...engine.citySolids])
      : [];
    const extensionStreetSigns = cityEnabled && layer.surface
      ? layoutStreetNameSigns(engine.traffic.graph, extension.intersectionIds, layer.surface,
        [...engine.citySolids, ...layer.furniturePlacementBounds, ...authoredStreetSigns.map(sign => sign.footprint)])
      : [];
    const streetNameSigns = [...authoredStreetSigns, ...extensionStreetSigns];
    if (streetNameSigns.length) {
      mountStreetNameSigns(root, streetNameSigns, software);
      engine.citySolids.push(...streetNameSigns.map(sign => sign.footprint));
    }
    updateTrafficStatics();
    trafficStaticsReady = true;
    if (extension.crosswalkIds.length) {
      cityCrosswalks = addCityCrosswalkVisuals(root, engine.traffic.graph, extension.crosswalkIds.filter(id=>!editedCrosswalks.has(id)), layer.surface?.onSurface, layer.crossingPaint);
      if(bridgeGrade)applyThiNgheMarkingGrade(cityCrosswalks);
    }
    if (cityEnabled && layer.surface) {
      restoreMotoTurnGuard = installCityMotoTurnGuard(engine.traffic, layer.surface.onSurface);
      if (options.vehicles !== false) restoreTrafficRecovery = installCityTrafficRecovery(engine.traffic, {
        generatedEdges: extension.edgeIds,
        authoredEdges: authoredTrafficEdges,
        asphalt: layer.surface.onSurface,
        solids: () => engine.citySolids,
      });
    }
    // Launch extra traffic and background actors after the first painted entry frame. Loading or
    // building them cannot delay a valid standing pose; the road graph, crossings and every
    // static obstacle above must already be installed before the first visible frame.
    if (citySignals || cityCrosswalks || streetNameSigns.length) engine.renderer.shadowMap.needsUpdate = true;
    if (cityEnabled) mountAmbient(() => {
      cityPopulation = addCityPedestrianPopulation(engine.traffic, city, extension, root, {
        cachedSunShadows: true,
        software,
        humanPresence: engine.humanPresence,
        groundHeightAt: npcBridgeGround,
        ambient: layer.surface ? {
          localSites: CITY_LOCAL_SOCIAL_SITES,
          coverRects: [...CITY_LOCAL_SOCIAL_SITES.map((site) => site.roof), ...layer.pedestrianAwnings],
          solidRects: [...engine.street.solids, ...engine.districts.solids,
            ...engine.citySolids.slice(cityBuildingSolidCount), ...layer.furniturePlacementBounds],
          onSidewalk: (x, z) => CITY_LOCAL_SOCIAL_SITES.some(({ sidewalk: r }) =>
            x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || layer.surface!.onSurface(x, z, "sidewalk"),
        } : undefined,
      });
    });
    if (cityEnabled && layer.surface && options.wildlife !== false) mountAmbient(() => {
      wildlife = addCityWildlife(root, layer.surface!, engine.traffic, software, worldDogCollision(engine));
      // Extend the public player-body resolver just for mounted Saigon, after stock
      // wall/vehicle collision and before the actual player position is committed.
      const presence = engine.humanPresence;
      const originalCollision = presence.resolvePlayerCollision;
      const withLeashes: typeof originalCollision = function (x, z, y, r, speed, now, dt) {
        const result = originalCollision.call(presence, x, z, y, r, speed, now, dt);
        if (engine.onBus || y >= 1.35 || speed <= .01 || !wildlife) return result;
        const rope = wildlife.resolvePlayerLeashes(engine.feet, result, y, r);
        return rope.caught ? { ...result, x: rope.x, z: rope.z } : result;
      };
      presence.resolvePlayerCollision = withLeashes;
      restoreLeashCollisions = () => {
        if (presence.resolvePlayerCollision === withLeashes) presence.resolvePlayerCollision = originalCollision;
      };
    });
    if (cityEnabled && options.vehicles !== false) mountAmbient(() => {
      riderHelmets = mountCityRiderHelmets(engine.traffic.vehicles);
      void spawnCityVehicles(engine.traffic, extension, root, {
        streetFleet: engine.streetFleet,
        compatibility:software,
        cooperative:true,
        player:() => ({x:engine.feet.x,z:engine.feet.z}),
        isCancelled: () => cancelled,
      }).catch((err) => console.error("[saigon] xe thành phố lỗi", err));
    });
    if (ambientQueue && layer.surface && layer.vinfastSiteReady) mountAmbient(() => {
      vinfastStaff = mountVinfastStaff(root, layer.surface!, software);
    });

    engine.registerOutdoorLightSpecs([...layer.lightSpecs,...(draftProps?.lightSpecs??[])]);
    // Use the target pose while Continue is still under its curtain; no wait for optional GLBs.
    if (options.resumePosition) {
      residence?.prefetchPool(new THREE.Vector3(options.resumePosition.x, options.resumePosition.y ?? 1.62, options.resumePosition.z));
    }
    const diagnostics = {
      buildMs: Math.round(performance.now() - t0),
      software,
      trees: layer.trees,
      corridorTrees: layer.corridorTrees,
      furnitureModels: layer.furnitureModels,
      cityChunks: layer.chunks ?? 0,
      corridors: extension.corridors,
      signalizedIntersections: citySignals?.groups.size ?? 0,
      citySolids: engine.citySolids.length,
      cityBuildingSolids: cityBuildingSolidCount,
      cityMedianSegments: layer.medianSegments,
      cityMedianLengthM: layer.medianLengthM,
      citySignalPoles: citySignalSolids.length,
      streetNameSigns: streetNameSigns.length,
      cityRoadEdges: extension.edgeIds.length,
      cityCrosswalks: extension.crosswalkIds.length,
      rejectedUtilitySites: layer.rejectedUtilitySites.length,
      get cityPedestrians() { return cityPopulation?.count ?? 0; },
      get cityVehicles() {
        return engine.traffic.vehicles.filter((vehicle) => vehicle.id.startsWith("CITY_VEH_")).length;
      },
      get cityWalkers() { return cityPopulation?.walkingCount ?? 0; },
      get cityGathering() { return cityPopulation?.gatheringCount ?? 0; },
      get cityPedestrianBehavior() { return cityPopulation?.behaviorCounts(); },
      bus06ConnectorEdges: extension.bus06Connector?.edgeIds.length ?? 0,
      bus06ConnectorStreet: extension.bus06Connector?.streetId ?? null,
    };

    let listenerX = Infinity, listenerY = Infinity, listenerZ = Infinity;
    const waterEdges = cityEnabled ? [...city.water, RESIDENCE_POOL.main] : [];
    const poolAppearanceAt = (x:number,y:number,z:number) => {
      const {deck} = RESIDENCE_POOL;
      const distance = Math.hypot(Math.max(deck.x0-x,0,x-deck.x1), Math.max(deck.z0-z,0,z-deck.z1));
      return Number(Boolean(residenceStream?.detailed))
        * (1-THREE.MathUtils.smoothstep(distance,2,11)) * (1-THREE.MathUtils.smoothstep(y,3,7));
    };
    return {
      city, layer, trafficExtension: extension, diagnostics,
      getUrbanAuditSignals() {
        return citySignals?.approaches.flatMap(approach=>{
          const pole=citySignals.groups.get(approach.intersectionId)?.getObjectByName(`signal-${approach.edgeId}`);
          return pole ? [{intersectionId:approach.intersectionId,edgeId:approach.edgeId,x:pole.position.x,z:pole.position.z,
            faceX:-approach.heading.dx,faceZ:-approach.heading.dz}] : [];
        }) ?? [];
      },
      startAmbientLife: () => ambientQueue?.start(),
      getStreamingPerf: () => ({ gpu: assetReveal.gpuStats(), hydration: engine.streamer.hydrationStats() }),
      poolOpticsAt: poolAppearanceAt,
      prepareResidenceAt(x: number,z: number) { residenceStream?.prepare(x,z); },
      async prepareResumeResidence(signal: AbortSignal) {
        const pose = options.resumePosition;
        if (!residenceStream || !pose) return !signal.aborted;
        const ready = await residenceStream.prepareCovered(pose.x,pose.z,signal);
        if (ready && residence) residence.prefetchPool(new THREE.Vector3(pose.x,pose.y ?? 1.62,pose.z));
        return ready;
      },
      getResidenceStreamStats: () => ({
        built: residenceStream?.built ?? false,
        detailed: residenceStream?.detailed ?? false,
        pending: residenceStream?.pending ?? false,
        buildMs: Math.round(residenceBuildMs),
        maxBuildSliceMs: Math.round(residenceMaxBuildSliceMs),
      }),
      update(dt: number, elapsedSeconds: number, rawFrameSeconds = dt) {
        if (cancelled) return;
        coreAttachment.update(dt, elapsedSeconds);
        // Static stalls stream once. A failed or pending umbrella download
        // must leave the court open both to the rain and to sunlight.
        if (!umbrellaShade && market.umbrellasReady) {
          umbrellaShade = true;
          const {bases,awnings} = courtUmbrellaShelter();
          layer.streetLighting?.addFixtures(bases,awnings);
          engine.atmosphere.addCityRainCovers(awnings);
        }
        const { x, y: earY, z } = engine.camera.position;
        // Re-evaluate the local sound mix only after a meaningful move.
        // The Web Audio gain ramps interpolate between these spatial samples.
        if (Math.abs(listenerX-x) + Math.abs(listenerZ-z) + Math.abs(listenerY-earY) >= .65) {
          listenerX = x; listenerY = earY; listenerZ = z;
          let water = 0;
          for (const edge of waterEdges) {
            const dx = Math.max(edge.x0-x, 0, x-edge.x1), dz = Math.max(edge.z0-z, 0, z-edge.z1);
            water = Math.max(water, 1 - THREE.MathUtils.smoothstep(dx * dx + dz * dz, 0, 64));
          }
          const nearGround = 1 - THREE.MathUtils.smoothstep(earY, 3, 11);
          engine.traffic.audio.setRainSurroundings(layer.foliageAt(x, z) * nearGround, water * nearGround);
        }
        if (vinfast) {
          const air = engine.atmosphere.state;
          engine.traffic.audio.setRainOnGlass(showroomGlassRain(x,earY,z,
            air.windX * air.windStrength, air.windZ * air.windStrength));
        }
        updateParking?.();
        if(alexAssetsReady)alexSun?.update(x,z,elapsedSeconds);
        const { nightFactor, wetness, timeOfDay, rainIntensity } = engine.atmosphere.state;
        layer.update(x, z, nightFactor, wetness, elapsedSeconds, rainIntensity, engine.atmosphere.sunDir);
        draftProps?.update(elapsedSeconds,nightFactor);
        thiNgheBridge?.update(x,z);
        const residenceInView=residenceStream?.update(x,z,rawFrameSeconds);
        // The district can prefetch props even while only its distant skyline is attached.
        residence?.prefetchPool(engine.camera.position);
        if (residenceInView) residence?.update(dt,nightFactor,engine.camera.position,engine.atmosphere.sunDir,engine.atmosphere.state.cloudCover,engine.atmosphere.state);
        else residenceSkyline?.setNight(nightFactor);
        cityPopulation?.update(dt, x, z, rainIntensity, {
          sunDir: engine.atmosphere.sunDir, night: nightFactor, rain: rainIntensity,
        });
        petrolimex?.update(nightFactor, x, z, dt);
        showroom?.update(x, z);
        riderHelmets?.update(dt);
        vinfast?.update(x, z, nightFactor);
        if (vinfast && Math.hypot(x - VINFAST_X, z + 53.7) < 80) {
          for (const spot of SHOWROOM_DISPLAY_CARS) displayCars.place(vinfast.display, spot, .011, VINFAST_FLOOR_Y + .011,
            () => unregisterDisplayCars?.(spot));
        }
        // Request the files on the ramp approach, not at boot or while passing the tower above B1.
        const { box, ramp, y } = RESIDENCE_GARAGE;
        if (garageDisplay && engine.camera.position.y < 4.3 && x > box.x0 - 12 && x < box.x1 + 12
          && z > box.z0 - 4 && z < ramp.z1 + 24) {
          for (const spot of GARAGE_DISPLAY_CARS) displayCars.place(garageDisplay, spot, y + .012, y + .012);
        }
        vinfastStaff?.update(dt, timeOfDay, x, z);
        assetReveal.refreshPriority();
        wildlife?.update(dt, x, z, Math.min(.2, rawFrameSeconds));
        if (layer.wind?.uTime) layer.wind.uTime.value = elapsedSeconds;
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
