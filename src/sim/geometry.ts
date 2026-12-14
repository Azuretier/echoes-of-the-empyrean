import { Vector3 } from 'three'
import { BRIDGES, ISLANDS } from '../level'
import { OBSTACLES } from '../world/obstacles'
import type { Controls, Telegraph } from './types'

export interface Point { x:number; z:number }
export const clamp = (v:number, min:number, max:number) => Math.max(min,Math.min(max,v))
export const approach = (a:number,b:number,k:number,dt:number) => b + (a-b)*Math.exp(-k*dt)
export const wrap = (r:number) => Math.atan2(Math.sin(r),Math.cos(r))
export const turn = (a:number,b:number,k:number,dt:number) => wrap(b + wrap(a-b)*Math.exp(-k*dt))
export const toward = (a:Point,b:Point) => Math.atan2(b.x-a.x,b.z-a.z)
export const distance = (a:Point,b:Point) => Math.hypot(b.x-a.x,b.z-a.z)
export const setHeading = (v:Vector3, angle:number, length=1) => v.set(Math.sin(angle)*length,0,Math.cos(angle)*length)

export function readAxes(out:Vector3, input:Controls) {
  const keys = input.held
  const x = +keys.has('KeyD') - +keys.has('KeyA')
  const z = +keys.has('KeyW') - +keys.has('KeyS')
  const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw)
  return out.set(z*sin - x*cos, 0, z*cos + x*sin).normalize()
}

/** A small positive tolerance admits a shoe overhanging the edge. */
export function islandAt(p:Point, tolerance=0) {
  for (let i=0;i<ISLANDS.length;i++) {
    const s = ISLANDS[i]
    if ((p.x-s.x)**2+(p.z-s.z)**2 <= (s.r+tolerance)**2) return i
  }
  return -1
}
export function floorAt(p:Point, tolerance=.12) {
  const i = islandAt(p,tolerance)
  if (i >= 0) return ISLANDS[i].y
  for (const b of BRIDGES) {
    if (Math.abs(p.x-b.x) <= b.w*.5+tolerance && Math.abs(p.z-b.z) <= b.d*.5+tolerance) return b.y
  }
  return -Infinity
}

export function pushFrom(pos:Point, center:Point, radius:number) {
  const x = pos.x-center.x, z = pos.z-center.z
  const length2 = x*x + z*z
  if (length2 >= radius*radius) return false
  if (length2 < 1e-10) pos.z += radius
  else {
    const ratio = radius / Math.sqrt(length2) - 1
    pos.x += x * ratio
    pos.z += z * ratio
  }
  return true
}
export function resolveWalls(pos:Vector3, radius:number, height:number) {
  for (const pillar of OBSTACLES) {
    if (pos.y + height > pillar.y && pos.y < pillar.y + pillar.h) {
      pushFrom(pos,pillar,radius + pillar.r)
    }
  }
}
export function confine(pos:Point, center:Point, radius:number) {
  const length = distance(pos,center)
  if (length > radius) {
    const ratio = radius / length
    pos.x = center.x + (pos.x-center.x) * ratio
    pos.z = center.z + (pos.z-center.z) * ratio
  }
}

/** Keep free-flight clear of the sides of the islands. A low ledge can be
 *  stepped onto, but a sheer wall has to be climbed or flown around. */
export function avoidCliffs(pos:Vector3,previousY:number) {
  for (const s of ISLANDS) {
    // A fast downward step crossing the surface must hit the floor before
    // testing the side of a cliff. Otherwise a landing could push the actor
    // horizontally to the outer rim in one frame.
    if (Math.max(previousY,pos.y) < s.y - .14) pushFrom(pos,s,s.r + .32)
  }
  pos.x = clamp(pos.x,-115,115)
  pos.z = clamp(pos.z,-243,58)
}

/** Resolve a fixed attack against the exact footprint drawn by the FX renderer. */
export function inFootprint(point:Point, mark:Telegraph, margin=0) {
  const dx = point.x - mark.pos.x, dz = point.z - mark.pos.z
  if (mark.shape === 'beam') {
    const s = Math.sin(mark.yaw), c = Math.cos(mark.yaw)
    const forward = dx*s + dz*c
    return forward >= -margin && forward <= mark.radius + margin &&
           Math.abs(dx*c-dz*s) <= mark.width*.5 + margin
  }
  const d = Math.hypot(dx,dz)
  if (d > mark.radius + margin) return false
  if (mark.shape === 'ring') return d + margin >= mark.radius - mark.width
  if (mark.shape === 'cone') {
    return d <= margin || Math.abs(wrap(Math.atan2(dx,dz)-mark.yaw)) <= mark.angle*.5 + margin/Math.max(.1,d)
  }
  return true
}
