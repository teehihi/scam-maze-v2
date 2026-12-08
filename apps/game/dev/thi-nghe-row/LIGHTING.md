# Thị Nghè alley lighting review
With Vite running, open `/dev/thi-nghe-row/?area=hem&oblique=1&road=1&alleySun=1&relight=1`.
Remove `relight=1` for the original lighting with the same camera, sun, exposure and surface finish.
Add `dusk=1` to both views for low sun. The local ground and pavement receive the existing directional shadow map; the near-wall warm fill is a static approximation estimated from ground probes. This is a development comparison, not a gameplay or global graphics change. No extra lights, geometry, or shadow pass are added by the test.
References: [Adrien Jean's Saigon photography](https://www.adrienjeanphotography.com/travel-through-history-and-time) and [Saigoneer's shaded hẻm photo essay](https://saigoneer.com/saigon-culture/6572-photos-exploring-saigon%E2%80%99s-sun-deprived-h%E1%BA%BBms). No reference photos are included.

## Frontage rollout
Three extra review viewpoints: `?cluster=opposite`, `?cluster=east`, and `?cluster=west`. Every replacement uses existing building bounds and must pass the sidewalk probes. The plan now includes up to 12 local sites; actual count depends on authored obstructions and the generated layout. No doors are made enterable. At most four clusters use their detailed art at once. Distant clusters retain the legacy meshes and near builds are staged one per update.
