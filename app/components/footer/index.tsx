import { Svg, Text, useCursor, useScroll } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FOOTER_LINKS } from "../../constants";
import { FooterLink } from "../../types";

const FooterLinkItem = ({ link }: { link: FooterLink }) => {
  const { size } = useThree();
  const isMobile = size.width < 768;
  const textRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const onPointerOver = () => setHovered(true);
  const onPointerOut = () => setHovered(false);
  const onClick = () => {
    window.open(link.url, '_blank');
  };
  const onPointerMove = (e: MouseEvent) => {
    if (isMobile) return;
    const hoverDiv = document.getElementById(`footer-link-${link.name}`);
    gsap.to(hoverDiv, {
      top: `${e.clientY + 14}px`,
      left: `${e.clientX}px`,
      duration: 0.6,
      // The newest tween already won; this just stops dozens of stale ones running per move.
      overwrite: 'auto',
    });
  };

  const fontProps = {
    font: "./Vercetti-Regular.woff",
    fontSize: 0.2,
    color: 'white',
    onPointerOver,
    onPointerMove,
    onPointerOut,
    onClick,
  };

  useEffect(() => {
    if (!document.getElementById(`footer-link-${link.name}`)) {
      const hoverDiv = document.createElement('div');
      hoverDiv.id = `footer-link-${link.name}`;
      hoverDiv.textContent = link.hoverText ?? link.name.toUpperCase();
      hoverDiv.style.position = 'fixed';
      hoverDiv.style.zIndex = '2';
      hoverDiv.style.bottom = '0';
      hoverDiv.style.opacity = '0';
      hoverDiv.style.left = window.innerWidth / 2 + 'px';
      hoverDiv.style.fontSize = '0.8rem';
      hoverDiv.style.pointerEvents = 'none';
      document.body.appendChild(hoverDiv);
    }
  }, [])

  useEffect(() => {
    if (isMobile) return

    const hoverDiv = document.getElementById(`footer-link-${link.name}`);

    if (hovered) {
      gsap.fromTo(hoverDiv, { opacity: 0 }, { opacity: 0.5, delay: 0.2 });
    } else {
      gsap.to(hoverDiv, { opacity: 0 });
    }

    gsap.to(textRef.current, {
      letterSpacing: hovered ? 0.3 : 0,
      duration: 0.3,
    });

    return () => {
      gsap.killTweensOf(hoverDiv);
      gsap.killTweensOf(textRef.current);
    }
  }, [hovered]);

  useCursor(hovered);

  if (isMobile) {
    return <Svg onClick={onClick} scale={0.0015} position={[0.1, 0.25, 0]} src={link.icon} />;
  }

  return (
    <Text ref={textRef} {...fontProps} >
      {link.name.toUpperCase()}
    </Text>
  )
}

// Phone icons: the SVGs are 256 units at scale 0.0015 and anchored at their left edge, drawn
// 0.1 to the right of their slot. The camera ends 7 units above the footer looking straight down.
const ICON_OFFSET = 0.1;
const ICON_SIZE = 256 * 0.0015;
const FOOTER_CAMERA_DISTANCE = 7;
const ICON_SPACING = 1.1;
const ICON_MARGIN = 0.3;

const Footer = () => {
  const { size } = useThree();
  const isMobile = size.width < 768;
  const groupRef = useRef<THREE.Group>(null);
  const data = useScroll();
  const fov = useThree((state) => (state.camera as THREE.PerspectiveCamera).fov);

  // The icon row was laid out from a fixed start, so it sat right of centre and the last icon
  // (the resume) ran off the right edge of most phones. Centre it like the desktop links, and
  // tighten the spacing only when the screen is too narrow for the original 1.1.
  const viewWidth = 2 * FOOTER_CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (size.width / size.height);
  const gaps = FOOTER_LINKS.length - 1;
  const iconSpacing = Math.min(ICON_SPACING, (viewWidth - 2 * ICON_MARGIN - ICON_SIZE) / gaps);
  const mobileStartX = -(gaps * iconSpacing) / 2 - ICON_OFFSET - ICON_SIZE / 2;

  useFrame(() => {
    const d = data.range(0.8, 0.2);
    if (groupRef.current) {
      groupRef.current.visible = d > 0;
    }
  });

  const getLinks = () => {
    return FOOTER_LINKS.map((link, i) => {
      return (
        <group key={i} position={[i * (isMobile ? iconSpacing : 2), 0, 0]}>
          <FooterLinkItem link={link} />
        </group>
      );
    });
  };

  return (
    <group position={[0, -44, 18]} rotation={[-Math.PI / 2, 0, 0]} ref={groupRef}>
      <group position={[isMobile ? mobileStartX : -4, 0, 0]}>
        {getLinks()}
      </group>
    </group>
  );
};

export default Footer;