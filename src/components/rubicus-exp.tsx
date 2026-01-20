import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { getCubes } from "../utils/cubes";
import { useRef, useState } from "react";
import { Quaternion, Vector3, type Group, type Object3DEventMap } from "three";
// import { DebugOverlay } from './debug-overlay';

type XYZ = "x" | "y" | "z";

type Hint = {
  position: Vector3;
  rotation: Vector3;
};

type RotationData = {
  rotationAxisName: XYZ;
  rotationAxisOffset: number;
  rotationDirection: number;
  hint: Hint;
};

type RotationAnimation = {
  peers: (Group<Object3DEventMap> | null)[];
  initialQuaternions: Quaternion[];
  targetQuaternion: Quaternion;
  progress: number;
  duration: number;
};

const itemSize = 1;
const itemsPerSide = 3;
const actionMin = (itemsPerSide - 2) * itemSize * 0.5;

const cubes = getCubes(itemSize, itemsPerSide);

export function RubicusExp() {
  // const isTouchDevice =
  //     'ontouchstart' in window || navigator.maxTouchPoints > 0;

  const [rotation, setRotation] = useState<RotationData | null>(null);

  const [rotationAnimation, setRotationAnimation] =
    useState<RotationAnimation | null>(null);

  const onHover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
  };

  const onHoverOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "default";
  };

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();

    if (rotationAnimation) {
      return;
    }

    const movePosition = e.point;
    const face = e.object;
    const cube = face.parent;

    if (!cube) {
      return;
    }

    const facePosition_g = new Vector3();
    face.getWorldPosition(facePosition_g);

    const cubePosition_g = new Vector3();
    cube.getWorldPosition(cubePosition_g);

    const pos_diff = facePosition_g.clone().sub(cubePosition_g);

    const faceAxis = Object.entries(pos_diff).reduce(
      (acc, [axis, value]) => {
        if (Math.abs(value) > Math.abs(acc.value)) {
          acc = { axis, value };
        }
        return acc;
      },
      { axis: "x", value: pos_diff.x },
    ).axis as XYZ;

    const rotationData = getRotationData(
      faceAxis,
      movePosition,
      cubePosition_g,
      actionMin,
    );

    if (rotationData) {
      setRotation(rotationData);
    } else {
      setRotation(null);
    }
  };

  const onLeave = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setRotation(null);
  };

  const onClick = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();

    if (rotationAnimation || !rotation) {
      return;
    }

    const { rotationAxisName, rotationAxisOffset, rotationDirection } =
      rotation;

    const peers = cubesRef.current.filter((group) => {
      const peerCube = group?.children[0];
      if (!peerCube) {
        return false;
      }
      const peerCubePosition_g = new Vector3();
      peerCube.getWorldPosition(peerCubePosition_g);
      return (
        Math.abs(peerCubePosition_g[rotationAxisName] - rotationAxisOffset) <
        0.001
      );
    });

    const initialQuaternions = peers.map((peer) =>
      peer ? peer.quaternion.clone() : new Quaternion(),
    );

    const targetQuaternion = new Quaternion();
    const rotationAngle = (Math.PI / 2) * rotationDirection;
    const rotationAxis = new Vector3(
      rotationAxisName === "x" ? 1 : 0,
      rotationAxisName === "y" ? 1 : 0,
      rotationAxisName === "z" ? 1 : 0,
    );
    targetQuaternion.setFromAxisAngle(rotationAxis, rotationAngle);

    setRotationAnimation({
      peers,
      initialQuaternions,
      targetQuaternion,
      progress: 0,
      duration: 0.3,
    });
  };

  const cubesRef = useRef<(Group<Object3DEventMap> | null)[]>([]);

  useFrame((_, delta) => {
    if (!rotationAnimation) {
      return;
    }

    const { peers, initialQuaternions, targetQuaternion, progress, duration } =
      rotationAnimation;

    const newProgress = Math.min(progress + delta / duration, 1);

    // Ease function (ease-in-out)
    const t =
      newProgress < 0.5
        ? 2 * newProgress * newProgress
        : 1 - Math.pow(-2 * newProgress + 2, 2) / 2;

    peers.forEach((peer, index) => {
      if (peer) {
        const initialQuat = initialQuaternions[index];
        const currentQuat = new Quaternion();

        currentQuat.copy(initialQuat);
        currentQuat.slerp(targetQuaternion.clone().multiply(initialQuat), t);

        peer.quaternion.copy(currentQuat);
      }
    });

    if (newProgress >= 1) {
      peers.forEach((peer, index) => {
        if (peer) {
          const finalQuat = targetQuaternion
            .clone()
            .multiply(initialQuaternions[index]);
          peer.quaternion.copy(finalQuat);
        }
      });

      setRotationAnimation(null);
    } else {
      setRotationAnimation({
        ...rotationAnimation,
        progress: newProgress,
      });
    }
  });

  return (
    <>
      {cubes.map((cube, index) => (
        <group
          ref={(el) => (cubesRef.current[index] = el)}
          key={index}
          onPointerOver={(e) => e.stopPropagation()}
        >
          <mesh position={cube.position}>
            <boxGeometry args={cube.size} />
            <meshBasicMaterial color={cube.color} />
            {cube.faces.map((face, faceIndex) => (
              <mesh
                key={faceIndex}
                position={face.position}
                onClick={onClick}
                onPointerOver={onHover}
                onPointerOut={onHoverOut}
                onPointerMove={onMove}
                onPointerLeave={onLeave}
              >
                <boxGeometry args={face.size} />
                <meshBasicMaterial color={face.color} />
              </mesh>
            ))}
          </mesh>
        </group>
      ))}
      {/* {rotation && (
                <group
                    position={rotation.hint.position}
                    rotation={[
                        rotation.hint.rotation.x,
                        rotation.hint.rotation.y,
                        rotation.hint.rotation.z,
                    ]}
                >
                    <mesh>
                        <torusGeometry args={[2.5, 0.1, 16, 100]} />
                        <meshStandardMaterial color="#888888" />
                    </mesh>
                </group>
            )} */}
      {/* <DebugOverlay>{isTouchDevice.toString()}</DebugOverlay> */}
    </>
  );
}

const getRotationData = (
  faceAxis: XYZ,
  clickPosition: Vector3,
  cubePosition_g: Vector3,
  actionMin: number,
): RotationData | undefined => {
  const [actionAxisA, actionAxisB]: [XYZ, XYZ] =
    faceAxis === "x" ? ["y", "z"] : faceAxis === "y" ? ["z", "x"] : ["x", "y"];

  const actionAxis =
    Math.abs(clickPosition[actionAxisA]) > Math.abs(clickPosition[actionAxisB])
      ? actionAxisA
      : actionAxisB;

  if (Math.abs(clickPosition[actionAxis]) < actionMin) {
    return;
  }

  const rotationAxisName =
    actionAxis === actionAxisA ? actionAxisB : actionAxisA;

  const rotationAxisOffset = cubePosition_g[rotationAxisName];

  let rotationDirection: number;

  if (actionAxis === actionAxisA) {
    rotationDirection =
      (clickPosition[actionAxisA] > 0 ? 1 : -1) *
      (cubePosition_g[faceAxis] > 0 ? 1 : -1);
  } else {
    rotationDirection =
      (clickPosition[actionAxisB] > 0 ? -1 : 1) *
      (cubePosition_g[faceAxis] > 0 ? 1 : -1);
  }

  const hintPosition = new Vector3(
    rotationAxisName === "x" ? rotationAxisOffset : 0,
    rotationAxisName === "y" ? rotationAxisOffset : 0,
    rotationAxisName === "z" ? rotationAxisOffset : 0,
  );
  const hintRotation = new Vector3(
    ...(rotationAxisName === "y"
      ? [Math.PI / 2, 0, 0]
      : rotationAxisName === "x"
        ? [0, Math.PI / 2, 0]
        : [0, 0, 0]),
  );

  const hint: Hint = {
    position: hintPosition,
    rotation: hintRotation,
  };

  return { rotationAxisName, rotationAxisOffset, rotationDirection, hint };
};
