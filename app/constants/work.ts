import * as THREE from "three";
import { WorkTimelinePoint } from "../types";

/*
 * The camera follows this path through the Dali scene inside the portal. The path must end by
 * z = -16 (where the original one ended): past that the terrain rises and the camera sinks into
 * the ground, hiding every point after it. More entries mean tighter spacing, not a longer path.
 * Also keep clear of the melting clocks (a point at x = -2, z = -10 puts the camera inside one)
 * and offset neighbours sideways, or the previous point's box sits right in front of the camera.
 */
export const WORK_TIMELINE: WorkTimelinePoint[] = [
  {
    point: new THREE.Vector3(0, 0, 0),
    year: '2021',
    title: "St. Peter's School",
    subtitle: 'Secondary (X), CBSE',
    position: 'right',
  },
  {
    point: new THREE.Vector3(-4, -4, -2.5),
    year: '2023',
    title: "St. Peter's School",
    subtitle: 'Senior Secondary (XII), Science',
    position: 'left',
  },
  {
    point: new THREE.Vector3(-3, -1, -5),
    year: '2024',
    title: 'Ramjas College, DU',
    subtitle: 'B.Sc (Hons.) Mathematics',
    position: 'left',
  },
  {
    point: new THREE.Vector3(2, -1, -7.5),
    year: '2024',
    title: 'IIT Madras',
    subtitle: 'B.S. Data Science & Applications',
    position: 'right',
  },
  {
    point: new THREE.Vector3(0, -1, -10),
    year: '2026',
    title: 'TailorTalk',
    subtitle: 'AI Engineer Intern',
    position: 'left',
  },
  {
    point: new THREE.Vector3(1, 0, -12),
    year: '2026',
    title: 'MySSCguide',
    subtitle: 'Mobile Application Developer',
    position: 'right',
  },
  {
    point: new THREE.Vector3(-2, 0.5, -14),
    year: '2026',
    title: 'Alstenia',
    subtitle: 'AI Automation & Frontend Intern',
    position: 'left',
  },
  {
    point: new THREE.Vector3(1, 1, -16),
    year: new Date().toLocaleDateString('default', { year: 'numeric' }),
    title: '?',
    subtitle: '???',
    position: 'right',
  }
]
