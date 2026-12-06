import { useGLTF } from '@react-three/drei';

// Serve the Draco decoder from this site (public/draco) instead of gstatic.com, so decoding the
// models doesn't wait on a connection to another origin. Imported by every model module so it
// runs before their useGLTF.preload calls.
useGLTF.setDecoderPath('draco/');
