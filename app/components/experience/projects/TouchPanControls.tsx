import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

/**
 * Claude generated this. Very good code ngl.
 *
 * Drag horizontally to pan the camera around the projects on touch devices.
 * Gesture state lives in refs, so the listeners are added once. As state, every touch
 * re-rendered and swapped the listeners mid-gesture, and the first moves of a drag were dropped.
 */
export const TouchPanControls = () => {
  const { camera } = useThree()
  const touchStartRef = useRef({ x: 0, y: 0 })
  const cameraRotationRef = useRef({ x: 0, y: 0 })
  const targetRotationRef = useRef({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)

  // Set initial camera and target rotation values
  useEffect(() => {
    cameraRotationRef.current = {
      x: camera.rotation.y,
      y: camera.rotation.x
    }
    targetRotationRef.current = {
      x: camera.rotation.y,
      y: camera.rotation.x
    }
  }, [camera])

  // Animation loop for smooth camera movement
  useFrame((_, delta) => {
    if (!camera) return

    // Same smoothing as the previous 0.05 per frame at 60fps, now independent of the frame
    // rate: 120Hz phones no longer pan twice as fast, and dropped frames don't make it lag.
    const dampingFactor = 1 - Math.pow(0.95, delta * 60)

    camera.rotation.y += (targetRotationRef.current.x - camera.rotation.y) * dampingFactor
    camera.rotation.x += (targetRotationRef.current.y - camera.rotation.x) * dampingFactor
  })

  // Handle touch events
  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDraggingRef.current = true
        touchStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        }
        // Remember current rotation as starting point
        cameraRotationRef.current = {
          x: targetRotationRef.current.x,
          y: targetRotationRef.current.y
        }
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current || e.touches.length !== 1) return

      // Calculate touch movement delta
      const touchX = e.touches[0].clientX
      const deltaX = touchX - touchStartRef.current.x

      // Update target rotation with sensitivity adjustment
      const sensitivity = 0.005
      const newRotationY = cameraRotationRef.current.x + deltaX * sensitivity

      // Apply rotation limits to prevent over-rotation
      const maxRotation = Math.PI / 3
      targetRotationRef.current.x = Math.max(Math.min(newRotationY, maxRotation), -maxRotation)
    }

    const handleTouchEnd = () => {
      isDraggingRef.current = false
    }

    // Passive: the handlers never call preventDefault, so the browser needn't wait on them.
    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: true })
    document.addEventListener('touchend', handleTouchEnd)
    document.addEventListener('touchcancel', handleTouchEnd)

    // Clean up event listeners
    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [])

  return null
}
