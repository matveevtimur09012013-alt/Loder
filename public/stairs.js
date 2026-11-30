import * as THREE from '/vendor/three.module.js';

export function createStairwell(_THREE, scene, material) {
  const group = new THREE.Group();
  group.name = 'stairwell';
  const addBox = (x, y, z, sx, sy, sz, mat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const wall = material.clone();
  wall.color.set(0x49453d);
  const tread = material.clone();
  tread.color.set(0x625746);
  for (let i = 0; i < 10; i++) {
    const progress = i / 9;
    addBox(29 - progress * 5, -progress * 2.6 + .08, 7, .82, .16, 2.1, tread);
  }
  addBox(26.5, -1.4, 5.83, 5.8, 2.8, .18, wall);
  addBox(26.5, -1.4, 8.17, 5.8, 2.8, .18, wall);
  addBox(29, -.15, 7, 2.2, .3, 2.2, wall);
  addBox(24, -2.75, 7, 2.2, .3, 2.2, wall);
  const railing = material.clone();
  railing.color.set(0x37322b);
  for (const z of [5.92, 8.08]) {
    addBox(26.5, -.55, z, 5.5, .09, .09, railing);
    addBox(26.5, -1.85, z, 5.5, .08, .08, railing);
    for (let i = 0; i < 8; i++) addBox(29 - i * .72, -1.18 + i * .19, z, .08, .8, .08, railing);
  }
  scene.add(group);
  return group;
}

export function stairVisualPosition(entity) {
  const progress = Math.max(0, Math.min(1, entity.stairsProgress || 0));
  const t = progress;
  return { x: 29 - 5 * t, y: -2.6 * t, z: 7, yaw: entity.yaw || 0 };
}

export function visualPosition(entity) {
  if (entity.location === 'STAIRS') return stairVisualPosition(entity);
  return { x: entity.x - (entity.location === 'BASEMENT' ? 85 : 0), y: entity.location === 'BASEMENT' ? -2.6 : 0, z: entity.z, yaw: entity.yaw || 0 };
}
