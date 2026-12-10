import type { HouseType } from '../map-editor/houses';
import type { Feature } from '../map-editor/types';

type VisualChoice = { source: HouseType; model: HouseType; visualHeight?: number };

// Only visual substitutions on four owner-placed plots. The draft, paths,
// colliders, facing, and user-selected models on all other plots stay intact.
const choices = new Map<string, VisualChoice>([
  ['draft:building:150d521e-4457-4675-a131-3a8d5a28a289', { source: 'breeze', model: 'hy3d-breeze-row' }],
  ['draft:building:cc206577-bb24-466d-99ca-701634a3543a', { source: 'modern', model: 'hy3d-ochre-corner', visualHeight: 12.4 }],
  ['draft:building:7842b93f-59b5-4e5d-b506-1d17aa907fd2', { source: 'modern', model: 'hy3d-glazed-row' }],
  ['draft:building:69577d33-aaa9-4828-a95e-31568b547678', { source: 'old', model: 'hy3d-alley-shop', visualHeight: 4.2 }],
]);

export function draftHouseVisual(f: Feature, enabled: boolean) {
  const choice = enabled && !f.locked ? choices.get(f.id) : undefined;
  return choice?.source === f.houseType ? choice : undefined;
}
