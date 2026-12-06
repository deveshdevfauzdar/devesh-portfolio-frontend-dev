'use client';

import { Text, useProgress } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import CloudContainer from "../models/Cloud";
import StarsContainer from "../models/Stars";
import WindowModel from "../models/WindowModel";
import TextWindow from "./TextWindow";

const TITLE_Z = -10;
// Where the camera sits while the title is on screen (the top of the page).
const HERO_CAMERA_Z = 5;

const Hero = () => {
  const titleRef = useRef<THREE.Mesh>(null);
  const { progress } = useProgress();

  useEffect(() => {
    if (progress === 100 && titleRef.current) {
      gsap.fromTo(titleRef.current.position, {
        y: -10,
        duration: 1,
      }, {
        y: 0,
        duration: 3
      });
    }
  }, [progress]);

  const fontProps = {
    font: "./soria-font.ttf",
    fontSize: 1.2,
  };

  // On portrait phones the one-line title is wider than the screen and ran off both edges.
  // Measure it once, and only where it doesn't fit, wrap it onto two centred lines of about
  // equal length. Wherever it fits (every desktop) it stays exactly as before.
  const [lineWidth, setLineWidth] = useState<number | null>(null);
  const viewWidth = useThree((state) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const distance = HERO_CAMERA_Z - TITLE_Z;
    const viewHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return viewHeight * (state.size.width / state.size.height);
  });
  const usableWidth = viewWidth * 0.9;
  const wrapWidth = lineWidth !== null && lineWidth > usableWidth
    ? Math.min(lineWidth * 0.6, usableWidth)
    : null;

  return (
    <>
      <Text position={[0, 2, TITLE_Z]} {...fontProps} ref={titleRef}
        maxWidth={wrapWidth ?? Infinity}
        textAlign="center"
        onSync={(text: { textRenderInfo?: { blockBounds: number[] } }) => {
          const bounds = text.textRenderInfo?.blockBounds;
          if (lineWidth === null && wrapWidth === null && bounds) setLineWidth(bounds[2] - bounds[0]);
        }}>
        Hi, I am Devesh Dev Fauzdar.
      </Text>
      <StarsContainer />
      <CloudContainer />
      <group position={[0, -25, 5.69]}>
        <pointLight castShadow position={[1, 1, -2.5]} intensity={60} distance={10} />
        <WindowModel receiveShadow />
        <TextWindow />
      </group>
    </>
  );
};

export default Hero;
