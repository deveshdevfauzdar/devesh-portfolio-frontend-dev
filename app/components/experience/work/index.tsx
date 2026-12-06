import { ScrollControls } from "@react-three/drei";
import { WORK_TIMELINE } from "@constants";
import { usePortalStore, useScrollStore } from "@stores";
import { useEffect } from "react";
import * as THREE from "three";
import { Memory } from "../../models/Memory";
import Timeline from "./Timeline";

// Keep the original scroll length per timeline entry (2 pages for 5 segments).
const TIMELINE_PAGES = (WORK_TIMELINE.length - 1) * 0.4;

const Work = () => {
  const isActive = usePortalStore((state) => state.activePortalId === 'work');
  // Selector only: subscribing to the whole store re-rendered this subtree every frame.
  const setScrollProgress = useScrollStore((state) => state.setScrollProgress);

  // Hack: ScrollControls doesn't work inside the portal out of the box, so while the
  // portal is active its scroll container is brought to the front and read manually.
  useEffect(() => {
    if (!isActive) return;

    const scrollWrapper = document.querySelector('div[style*="z-index: -1"]') as HTMLElement | null;
    const originalScrollWrapper = document.querySelector('div[style*="z-index: 1"]') as HTMLElement | null;
    if (!scrollWrapper || !originalScrollWrapper) return;

    const handleScroll = () => {
      const scrollHeight = scrollWrapper.scrollHeight - scrollWrapper.clientHeight;
      setScrollProgress(Math.min(Math.max(scrollWrapper.scrollTop / scrollHeight, 0), 1));
    };

    setScrollProgress(0);
    scrollWrapper.addEventListener('scroll', handleScroll);
    scrollWrapper.style.zIndex = '1';
    originalScrollWrapper.style.zIndex = '-1';

    // Same function instance on removal, so listeners no longer pile up per visit.
    return () => {
      scrollWrapper.removeEventListener('scroll', handleScroll);
      scrollWrapper.scrollTo({ top: 0, behavior: 'smooth' });
      setScrollProgress(0);
      scrollWrapper.style.zIndex = '-1';
      originalScrollWrapper.style.zIndex = '1';
    };
  }, [isActive]);

  return (
    <group>
      <mesh receiveShadow>
        <planeGeometry args={[4, 4, 1]} />
        <shadowMaterial opacity={0.1} />
      </mesh>
      <ScrollControls style={{ zIndex: -1}} pages={TIMELINE_PAGES} maxSpeed={0.4}>
        <Memory scale={new THREE.Vector3(5, 5, 5)} position={new THREE.Vector3(0, -6, 1)}/>
        <Timeline />
      </ScrollControls>
    </group>
  );
};

export default Work;