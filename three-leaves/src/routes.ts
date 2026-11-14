export interface WalkthroughRoute {
 id: string
 label: string
 video: string
 poster: string
 audio: string
 fps: number
 chapters: { label: string; time: number }[]
}
// Register only routes with their own verified or explicitly conceptual footage.
// This concept film implies no floor number or apartment configuration.
export const routes: WalkthroughRoute[] = [{
 id: 'featured-concept', label: 'Featured concept walkthrough',
 video: '/videos/three-leaves-flow-clean.mp4',
 poster: '/videos/three-leaves-flow-clean-poster.jpg',
 audio: '/videos/three-leaves-flow-soundtrack.m4a', fps: 24,
 chapters: [
  { label: 'Exterior reveal', time: 0 },
  { label: 'Floor separation', time: 4.5 },
  { label: 'Living & dining', time: 9.4 },
  { label: 'Kitchen', time: 17.1 },
  { label: 'Bedroom', time: 19.5 },
  { label: 'Balcony', time: 23 },
 ],
}]
