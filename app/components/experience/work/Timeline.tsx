import { Box, Edges, Line, Text, TextProps } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { usePortalStore, useScrollStore } from "@stores";
import gsap from "gsap";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { isMobile } from "react-device-detect";
import * as THREE from "three";
import type { Line2 } from "three-stdlib";

import { WORK_TIMELINE } from "@constants";
import { WorkTimelinePoint } from "@types";

const reusableLeft = new THREE.Vector3(-0.3, 0, -0.1);

/**
 * Show the first `pointCount` points of a line. The geometry always holds the whole curve and
 * only the number of drawn segments changes. Passing new points every frame made drei rebuild
 * the geometry and dispose the line material, recompiling its shader on every scroll frame.
 */
const showLinePoints = (line: Line2 | null, pointCount: number) => {
  if (!line) return;
  const segments = Math.max(0, pointCount - 1);
  line.geometry.instanceCount = segments;
  line.visible = segments > 0;
};
const reusableRight = new THREE.Vector3(0.3, 0, -0.1);

const TimelinePoint = memo(({ point, diff, visible }: { point: WorkTimelinePoint, diff: number, visible: boolean }) => {
  const getPoint = useMemo(() => {
    switch (point.position) {
      case 'left': return reusableLeft;
      case 'right': return reusableRight;
      default: return new THREE.Vector3();
    }
  }, [point.position]);

  const textAlign = point.position === 'left' ? 'right' : 'left';

  const textProps: Partial<TextProps> = useMemo(() => ({
    font: "./Vercetti-Regular.woff",
    color: "white",
    anchorX: textAlign,
    fillOpacity: 2 - 2 * diff,
  }), [textAlign, diff]);

  const titleProps = useMemo(() => ({
    ...textProps,
    font: "./soria-font.ttf",
    fontSize: 0.45,
    maxWidth: 3,
  }), [textProps]);

  return (
    <group position={point.point} scale={isMobile ? 0.35 : 0.6} visible={visible}>
      <Box args={[0.2, 0.2, 0.2]} position={[0, 0, -0.1]} scale={[1 - diff, 1 - diff, 1 - diff]}>
        <meshBasicMaterial color="white" wireframe />
        <Edges color="white" lineWidth={1.5} />
      </Box>
      <group>
        <group position={getPoint}>
          <Text {...textProps} fontSize={0.3} position={[-diff / 2, 0, 0]}>
            {point.year}
          </Text>
          <group position={[0, -0.5, 0]}>
            <Text {...titleProps} fontSize={0.45} maxWidth={3} position={[0, -diff / 2, 0]}>
              {point.title}
            </Text>
            <Text {...textProps} fontSize={0.18} {...(isMobile ? {
              // Phones: the point sits mid-screen, so a label gets half the screen width. Wrap
              // long subtitles instead of running them off the edge. Top-anchored at the same
              // spot a one-line subtitle had, so extra lines grow downward, away from the title.
              maxWidth: 1.7,
              textAlign,
              anchorY: 'top',
              position: [0, -0.55 - diff + 0.108, 0],
            } as Partial<TextProps> : {
              position: [0, -0.55 - diff, 0],
            })}>
              {point.subtitle}
            </Text>
          </group>
        </group>
      </group>
    </group>
  );
});
TimelinePoint.displayName = 'TimelinePoint';

const Timeline = () => {
  const { camera } = useThree();
  const isActive = usePortalStore((state) => state.activePortalId === 'work');
  // Follow the portal's own scroll only while it is open, otherwise stay at the start.
  const progress = useScrollStore((state) => (isActive ? state.scrollProgress : 0));
  const timeline = useMemo(() => WORK_TIMELINE, []);

  const curve = useMemo(() => new THREE.CatmullRomCurve3(timeline.map(p => p.point), false), [timeline]);
  const curvePoints = useMemo(() => curve.getPoints(500), [curve]);
  // Every point stays mounted and is only shown once reached. Mounting them mid-scroll built
  // their boxes, edges and text layouts while scrolling, which stuttered on phones.
  const visibleCount = Math.max(1, Math.round(progress * (timeline.length - 1) + 1));

  const solidLineRef = useRef<Line2>(null);
  const dashedLineRef = useRef<Line2>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(() => {
    showLinePoints(solidLineRef.current, Math.max(1, Math.ceil(progress * curvePoints.length)));
  }, [progress, curvePoints]);

  useFrame((_, delta) => {
    if (isActive) {
      const position = curve.getPoint(progress);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, (isMobile ? -1 : -2) + position.x, 4, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, -39 + position.z, 4, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, 13 - position.y, 4, delta);
    }
  });

  const groupRef = useRef<THREE.Group>(null);

  // Layout effect so the dashed line is hidden before the first frame is drawn.
  useLayoutEffect(() => {
    const tl = gsap.timeline();
    if (groupRef.current) {
      tl.to(groupRef.current.scale, {
        x: isActive ? 1 : 0,
        y: isActive ? 1 : 0,
        z: isActive ? 1 : 0,
        duration: 1,
        delay: isActive ? 0.4 : 0,
      });
      tl.to(groupRef.current.position, {
        y: isActive ? 0 : -2,
        duration: 1,
        delay: isActive ? 0.4 : 0,
      }, 0);
    }

    const clearTimers = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };

    clearTimers();
    showLinePoints(dashedLineRef.current, 0);

    if (isActive) {
      let i = 0;
      // Cleared on exit too: previously a quick exit let this start after leaving the portal.
      timeoutRef.current = setTimeout(() => {
        intervalRef.current = setInterval(() => {
          const p = i++ / 100;
          showLinePoints(dashedLineRef.current, Math.max(1, Math.ceil(p * curvePoints.length)));
          if (i > 100 && intervalRef.current) clearInterval(intervalRef.current);
        }, 10);
      }, 1000);
    }

    return clearTimers;
  }, [isActive]);

  return (
    <group position={[0, -0.1, -0.1]}>
      <Line ref={solidLineRef} points={curvePoints} color="white" lineWidth={3} />
      <Line
        ref={dashedLineRef}
        points={curvePoints}
        color="white"
        lineWidth={0.5}
        dashed
        dashSize={0.25}
        gapSize={0.25}
      />
      <group ref={groupRef}>
        {timeline.map((point, i) => {
          const visible = i < visibleCount;
          // Hidden points keep a fixed diff so they skip re-rendering while scrolling.
          const diff = visible ? Math.min(2 * Math.max(i - (progress * (timeline.length - 1)), 0), 1) : 1;
          return <TimelinePoint point={point} key={i} diff={diff} visible={visible} />;
        })}
      </group>
    </group>
  );
};

export default Timeline;
