// Voxel/Minecraft a sério (capturas v341): câmara ATRÁS do jogador a
// seguir, personagem de costas à escala, nunca close-up frontal por
// defeito nem movimento ilógico para baixo.
export const VOXEL_CAMERA = { mode: 'behind', yaw: 0, pitch: 16, zoom: 1.05 } as const; // v354 afastada à escala: cavaleiro não tapa a vista
/** Jogador nasce de costas para a câmara (ry 180 = virado para -z). */
export const VOXEL_PLAYER_RY = 180;
const norm180 = (a: number) => ((a + 540) % 360) - 180;
/** Câmara atrás: yaw alinhado com as costas do jogador, pitch são, zoom perto. */
export function voxelCameraBehind(cam: { yaw?: number; pitch?: number; zoom?: number; mode?: string } | null | undefined, playerRy = VOXEL_PLAYER_RY): boolean {
  if (!cam) return false;
  // yaw 0 = câmara em +z atrás de quem está virado para -z (ry 180).
  const expectedYaw = norm180(playerRy - 180);
  return Math.abs(norm180((cam.yaw ?? 999) - expectedYaw)) <= 35
    && (cam.pitch ?? 0) >= 10 && (cam.pitch ?? 99) <= 28
    && (cam.zoom ?? 0) >= 0.85 && (cam.zoom ?? 9) <= 1.3 // v354 zoom 1.35 = personagem enorme a tapar
    && (!cam.mode || cam.mode === 'behind');
}
export function validateVoxelLife(): boolean {
  return voxelCameraBehind(VOXEL_CAMERA)
    && !voxelCameraBehind({ mode: 'behind', yaw: -24, pitch: 34, zoom: 1.02 }) // captura v341: diagonal alta longe
    && !voxelCameraBehind({ mode: 'behind', yaw: 180, pitch: 16, zoom: 1.95 }) // frente/close-up frontal
    && !voxelCameraBehind({ mode: 'behind', yaw: 0, pitch: 4, zoom: 1.05 }) // dentro do terreno
    && !voxelCameraBehind({ mode: 'behind', yaw: 0, pitch: 18, zoom: 1.35 }) // v354 perto demais: tapa a vista
    && VOXEL_PLAYER_RY === 180;
}
