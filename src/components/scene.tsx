import { Canvas } from "@react-three/fiber";
import {
  // Environment,
  OrbitControls,
} from "@react-three/drei";
import { RubicusExp } from "./rubicus-exp";

export function RubicusScene() {
  return (
    <Canvas camera={{ fov: 50, position: [5, 5, 5] }}>
      {/* <Environment preset="studio" /> */}
      <OrbitControls />
      <RubicusExp />
      {/* <axesHelper args={[5]} /> */}
    </Canvas>
  );
}
