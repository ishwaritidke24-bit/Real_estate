import { Vector3, CatmullRomCurve3 } from 'three'

// Coordinates are production estimates, never verified construction measurements.
// Blender's Y axis becomes -Z in glTF. All doorway crossings stay in the hall.
export const ROOMS = ['Entrance', 'Living & dining', 'Kitchen', 'Primary bedroom', 'Guest bedroom', 'Bedroom three', 'Balcony']
export const STOPS = [0, .12, .32, .50, .68, .82, 1]
const points = [
 [0,1.65,-10], [0,1.65,-7.5], [0,1.65,-5.5], [0,1.65,-4],
 [-2.5,1.65,-4], [-2.7,1.65,-2.3], [-2.7,1.65,0],
 [-2.7,1.65,2.8], [-2.7,1.65,4.1], [-2.5,1.65,4],
 [0,1.65,4], [0,1.65,0], [0,1.65,-4], [2.7,1.65,-4],
 [2.9,1.65,-4.6], [2.7,1.65,-4], [0,1.65,-4],
 [0,1.65,0], [2.7,1.65,0], [2.9,1.65,-.4], [2.7,1.65,0],
 [0,1.65,0], [0,1.65,4], [2.7,1.65,4], [2.9,1.65,3.5],
 [2.7,1.65,4], [0,1.65,4], [0,1.65,6], [0,1.65,7.7], [0,1.65,8.1]
]
export const route = new CatmullRomCurve3(points.map(p=>new Vector3(...p)),false,'centripetal',.1)
export const roomAt = (t:number) => t<.08?0:t<.25?1:t<.40?2:t<.59?3:t<.75?4:t<.90?5:6
export function lookAtRoute(t:number) {
 const room = roomAt(t)
 return new Vector3(...([
 [0,1.6,-4],[-5.5,1.2,-3],[-7,1.3,4],[5,1.2,-4],[5,1.2,0],[5,1.2,4],[0,1.5,40]
 ][room] as [number,number,number]))
}
export const WALK_START=.48
export const WALK_END=.98
export const walkT = (p:number) => Math.max(0,Math.min(1,(p-WALK_START)/(WALK_END-WALK_START)))
export const LEVELS = Array.from({length:9},(_,i)=>String.fromCharCode(65+i))
