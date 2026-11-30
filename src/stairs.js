'use strict';

const GROUND = 'GROUND';
const STAIRS = 'STAIRS';
const BASEMENT = 'BASEMENT';
const GROUND_ENTRY = Object.freeze({ x: 29, z: 7 });
const BASEMENT_ENTRY = Object.freeze({ x: 109, z: 7 });
const STAIR_LENGTH = 5;

function locationFor(entity) {
  if (entity.location === STAIRS) return STAIRS;
  return entity.x > 90 ? BASEMENT : GROUND;
}

function beginTransition(entity, direction = 1) {
  if (locationFor(entity) === STAIRS) return false;
  entity.location = STAIRS;
  entity.stairsProgress = direction > 0 ? 0 : 1;
  entity.stairsFrom = entity.x > 90 ? BASEMENT : GROUND;
  entity.x = entity.stairsFrom === GROUND ? GROUND_ENTRY.x : BASEMENT_ENTRY.x;
  entity.z = entity.stairsFrom === GROUND ? GROUND_ENTRY.z : BASEMENT_ENTRY.z;
  return true;
}

function advanceTransition(entity, direction, speed, dt) {
  if (locationFor(entity) !== STAIRS || !direction) return false;
  const delta = Math.max(0, speed * dt) / STAIR_LENGTH;
  entity.stairsProgress = Math.max(0, Math.min(1, entity.stairsProgress + Math.sign(direction) * delta));
  if (entity.stairsProgress <= 0 || entity.stairsProgress >= 1) {
    const destination = entity.stairsProgress >= 1 ? BASEMENT : GROUND;
    const entry = destination === BASEMENT ? BASEMENT_ENTRY : GROUND_ENTRY;
    entity.location = destination;
    entity.x = entry.x;
    entity.z = entry.z;
    entity.stairsProgress = null;
    entity.stairsFrom = null;
    entity.transitionCooldown = 1;
    return true;
  }
  return false;
}

function publicLocation(entity) {
  const location = locationFor(entity);
  return { location, stairsProgress: location === STAIRS ? entity.stairsProgress : null };
}

module.exports = { GROUND, STAIRS, BASEMENT, GROUND_ENTRY, BASEMENT_ENTRY, STAIR_LENGTH, locationFor, beginTransition, advanceTransition, publicLocation };
