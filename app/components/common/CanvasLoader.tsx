'use client';

import { useGSAP } from "@gsap/react";
import { PerformanceMonitor, Preload, ScrollControls, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { Suspense, useEffect, useRef, useState } from "react";
import { isMobile } from "react-device-detect";

import { useThemeStore } from "@stores";


import Preloader from "./Preloader";
import ProgressLoader from "./ProgressLoader";
import { ScrollHint } from "./ScrollHint";
import ThemeSwitcher from "./ThemeSwitcher";
// import {Perf} from "r3f-perf"

// Highest pixel ratio the canvas renders at: 2 on desktop as before, 1.5 on phones. Phone
// screens are 3x, and every extra pixel is drawn three times a frame on the experience
// section (the scene and both portals), which is more than mid-range phone GPUs can keep up with.
const getMaxDpr = () => Math.min(Math.max(window.devicePixelRatio || 1, 1), isMobile ? 1.5 : 2);
const getDpr = (factor: number) => {
  const maxDpr = getMaxDpr();
  return Math.round((1 + (maxDpr - 1) * factor) * 100) / 100;
};

const CanvasLoader = (props: { children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundColor = useThemeStore((state) => state.theme.color);
  const { progress } = useProgress();
  // Start at the final resolution: changing it later reallocates the canvas and every buffer.
  const [dpr, setDpr] = useState<number | [number, number]>(() => typeof window === 'undefined' ? [1, 2] : getDpr(1));
  const perfRef = useRef({ last: 1, lowest: 1, direction: 0, reversals: 0 });
  const [canvasStyle, setCanvasStyle] = useState<React.CSSProperties>({
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0,
    overflow: "hidden",
  });

  useEffect(() => {
    if (!isMobile) {
      const borderStyle = {
        inset: '1rem',
        width: 'calc(100% - 2rem)',
        height: 'calc(100% - 2rem)',
      };
      setCanvasStyle({ ...canvasStyle, ...borderStyle })
    }
  }, [isMobile]);

  useGSAP(() => {
    if (progress === 100) {
      gsap.to('.base-canvas', { opacity: 1, duration: 3, delay: 1 });
    }
  }, [progress]);

  useGSAP(() => {
    gsap.to(ref.current, {
      backgroundColor: backgroundColor,
      duration: 1,
    });
    gsap.to(canvasRef.current, {
      backgroundColor: backgroundColor,
      duration: 1,
      ...noiseOverlayStyle,
    });
  }, [backgroundColor]);

  const noiseOverlayStyle = {
    backgroundBlendMode: "soft-light",
    backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23a)'/%3E%3C/svg%3E\")",
    backgroundRepeat: "repeat",
    backgroundSize: "100px",
  };

  return (
    <div className="h-[100dvh] wrapper relative">
      <div className="h-[100dvh] relative" ref={ref}>
        <Canvas className="base-canvas"
          shadows
          style={canvasStyle}
          ref={canvasRef}
          dpr={dpr}
          onCreated={({ gl }) => {
            // Render shadows only when a caster moves (see WindowModel) instead of
            // re-rendering the point light's 6-face shadow map every frame.
            gl.shadowMap.autoUpdate = false;
            gl.shadowMap.needsUpdate = true;
            // The hero window's glass is a transmission material: three re-renders the scene
            // behind it into a full-size 4x MSAA buffer every frame it's on screen. Render that
            // at 1x CSS pixels instead of the canvas's 1.5-2x; the glass blurs it anyway.
            gl.transmissionResolutionScale = 1 / getMaxDpr();
          }}>
          {/* <Perf/> */}
          <Suspense fallback={null}>
            <ambientLight intensity={0.5} />

            <ScrollControls pages={4} damping={0.4} maxSpeed={1} distance={1} style={{ zIndex: 1 }}>
              {props.children}
              <Preloader />
            </ScrollControls>

            <Preload all />
          </Suspense>
          {/* Full resolution by default. Only if a device can't hold its frame rate for a
              few seconds, step the pixel ratio down (and back up when it recovers). */}
          {progress === 100 && (
            <PerformanceMonitor
              factor={1}
              step={0.25}
              onChange={({ factor }) => {
                const perf = perfRef.current;
                const direction = Math.sign(factor - perf.last);
                if (direction === 0) return;
                if (perf.direction !== 0 && direction !== perf.direction) perf.reversals++;
                perf.direction = direction;
                perf.last = factor;
                perf.lowest = Math.min(perf.lowest, factor);
                // A device on the edge would otherwise bounce between two resolutions forever,
                // and each change is a visible hitch. After bouncing twice, settle on the lower
                // one and only ever go down from there.
                setDpr(getDpr(perf.reversals >= 2 ? perf.lowest : factor));
              }}
            />
          )}
        </Canvas>
        <ProgressLoader progress={progress} />
      </div>
      <ThemeSwitcher />
      <ScrollHint />
    </div>
  );
};

export default CanvasLoader;