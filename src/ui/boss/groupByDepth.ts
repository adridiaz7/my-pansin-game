import type * as Phaser from 'phaser';

type Drawing = Phaser.GameObjects.GameObject & { depth?: number };

/**
 * Mete los dibujos en un contenedor por cada capa, conservando su orden: así se mueven juntos sin que
 * quien los creó se entere, y siguen intercalados con lo demás igual que antes.
 */
export function groupByDepth(
  scene: Phaser.Scene,
  drawings: readonly Drawing[],
): Phaser.GameObjects.Container[] {
  const groups = new Map<number, Phaser.GameObjects.Container>();
  for (const drawing of drawings) {
    const depth = drawing.depth ?? 0;
    let group = groups.get(depth);
    if (!group) {
      group = scene.add.container(0, 0).setDepth(depth);
      groups.set(depth, group);
    }
    group.add(drawing);
  }
  return [...groups.values()];
}
