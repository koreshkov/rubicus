import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { getCubes } from '../utils/cubes';
import { useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { RoundedBoxGeometry } from '@react-three/drei';
import {
    Color,
    Quaternion,
    Vector3,
    type Group,
    type Object3DEventMap,
} from 'three';
// import { UiOverlay } from './ui-overlay';
// import { DebugOverlay } from './debug-overlay';

type XYZ = 'x' | 'y' | 'z';

type RotationData = {
    rotationAxisName: XYZ;
    rotationAxisOffset: number;
    rotationDirection: number;
};

type RotationAnimation = {
    layer: (Group<Object3DEventMap> | null)[];
    initialQuaternions: Quaternion[];
    targetQuaternion: Quaternion;
    progress: number;
    duration: number;
    rotation: RotationData;
};

const itemSize = 1;
const itemsPerSide = 3;
const actionMin = (itemsPerSide - 2) * itemSize * 0.5;

export const RubicusExp = forwardRef<{ shuffle: () => void }>((_props, ref) => {
    const [cubes] = useState(() => getCubes(itemSize, itemsPerSide));

    const cubesRef = useRef<(Group<Object3DEventMap> | null)[]>([]);

    const isTouchDevice =
        'ontouchstart' in window || navigator.maxTouchPoints > 0;

    const [rotation, setRotation] = useState<RotationData | null>(null);

    const [rotationAnimation, setRotationAnimation] = useState<
        RotationAnimation[]
    >([]);

    const [, setIsHover] = useState(false);

    const getHoverColor = (baseColor: string) => {
        const color = new Color(baseColor);
        // if (isHover) {
        //     color.multiplyScalar(1.3); // Lighten by 30%
        //     // or color.lerp(new Color('white'), 0.3); // Mix with white
        // }
        return color;
    };

    const onMove = (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();

        if (rotationAnimation.length) {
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
            { axis: 'x', value: pos_diff.x }
        ).axis as XYZ;

        const rotationData = getRotationData(
            faceAxis,
            movePosition,
            cubePosition_g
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

        if (rotationAnimation.length || !rotation) {
            return;
        }

        const animation = getAnimationFromRotationData(
            cubesRef.current,
            rotation,
            0.3
        );

        setRotationAnimation((current) => [...current, animation]);
    };

    const reset = () => {
        if (rotationAnimation.length) {
            return;
        }
        cubesRef.current.forEach((group) => {
            if (group) {
                group.rotation.set(0, 0, 0);
                group.updateMatrixWorld();
            }
        });
    };

    const shuffle = () => {
        if (rotationAnimation.length) {
            return;
        }

        const attemptsMax = 100;
        const shuffleAnimation: RotationAnimation[] = [];

        for (let i = 0; shuffleAnimation.length < 10 && i < attemptsMax; i++) {
            const rotationData = getRandownRotationData(cubesRef.current);

            if (!rotationData) {
                continue;
            }

            if (shuffleAnimation.length) {
                const lastAnimation =
                    shuffleAnimation[shuffleAnimation.length - 1];
                const isSameAxis =
                    lastAnimation.rotation.rotationAxisName ===
                    rotationData.rotationAxisName;
                const isSameOffset =
                    lastAnimation.rotation.rotationAxisOffset ===
                    rotationData.rotationAxisOffset;
                if (
                    isSameAxis &&
                    isSameOffset &&
                    lastAnimation.rotation.rotationDirection !==
                        rotationData.rotationDirection
                ) {
                    continue;
                }
            }

            const animation = getAnimationFromRotationData(
                cubesRef.current,
                rotationData,
                0.2
            );

            shuffleAnimation.push({
                ...animation,
                layer: [],
            });
        }

        setRotationAnimation(shuffleAnimation);
    };

    useImperativeHandle(ref, () => ({
        shuffle,
        reset,
    }));

    useFrame((_, delta) => {
        if (!rotationAnimation.length) {
            return;
        }

        const currentAnimation = rotationAnimation[0];

        const {
            targetQuaternion,
            progress,
            duration,
            rotation: { rotationAxisName, rotationAxisOffset },
        } = currentAnimation;

        let layer = currentAnimation.layer;
        let initialQuaternions = currentAnimation.initialQuaternions;

        if (progress === 0 && layer.length === 0) {
            layer = getRotationLayer(
                rotationAxisName,
                rotationAxisOffset,
                cubesRef.current
            );
            initialQuaternions = layer.map((group) =>
                group ? group.quaternion.clone() : new Quaternion()
            );
        }

        const newProgress = Math.min(progress + delta / duration, 1);

        // Ease function (ease-in-out)
        const t =
            newProgress < 0.5
                ? 2 * newProgress * newProgress
                : 1 - Math.pow(-2 * newProgress + 2, 2) / 2;

        layer.forEach((group, index) => {
            if (group) {
                const initialQuat = initialQuaternions[index];
                const currentQuat = new Quaternion();

                currentQuat.copy(initialQuat);
                currentQuat.slerp(
                    targetQuaternion.clone().multiply(initialQuat),
                    t
                );

                group.quaternion.copy(currentQuat);
            }
        });

        if (newProgress >= 1) {
            layer.forEach((group, index) => {
                if (group) {
                    const finalQuat = targetQuaternion
                        .clone()
                        .multiply(initialQuaternions[index]);
                    group.quaternion.copy(finalQuat);
                }
            });

            setRotationAnimation((current) => current.slice(1));
        } else {
            setRotationAnimation((current) => {
                const updated = [...current];
                updated[0] = {
                    ...updated[0],
                    layer,
                    initialQuaternions,
                    progress: newProgress,
                };
                return updated;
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
                        <RoundedBoxGeometry
                            args={[...cube.size]}
                            radius={cube.radius}
                        />
                        <meshStandardMaterial
                            color={cube.color}
                            roughness={0}
                        />
                        {cube.faces.map((face, faceIndex) => (
                            <mesh
                                key={faceIndex}
                                position={face.position}
                                onClick={onClick}
                                onPointerMove={onMove}
                                onPointerEnter={() => {
                                    setIsHover(true);
                                }}
                                onPointerLeave={(e) => {
                                    setIsHover(false);
                                    onLeave(e);
                                }}
                                onPointerDown={(e) => {
                                    if (isTouchDevice) onMove(e);
                                }}
                                onPointerUp={(e) => {
                                    if (isTouchDevice) onClick(e);
                                }}
                            >
                                <RoundedBoxGeometry
                                    args={[...face.size]}
                                    radius={face.radius}
                                />
                                <meshStandardMaterial
                                    color={getHoverColor(face.color)}
                                    roughness={0.2}
                                />
                            </mesh>
                        ))}
                    </mesh>
                </group>
            ))}
            {/* <DebugOverlay>{isTouchDevice.toString()}</DebugOverlay> */}
            {/* <UiOverlay>
                <button onClick={shuffle}>Shuffle</button>
            </UiOverlay> */}
        </>
    );
});

const getRotationData = (
    faceAxis: XYZ,
    actionPosition: Vector3,
    cubePosition_g: Vector3
): RotationData | undefined => {
    const [actionAxisA, actionAxisB]: [XYZ, XYZ] =
        faceAxis === 'x'
            ? ['y', 'z']
            : faceAxis === 'y'
              ? ['z', 'x']
              : ['x', 'y'];

    const actionAxis =
        Math.abs(actionPosition[actionAxisA]) >
        Math.abs(actionPosition[actionAxisB])
            ? actionAxisA
            : actionAxisB;

    if (Math.abs(actionPosition[actionAxis]) < actionMin) {
        return;
    }

    const rotationAxisName =
        actionAxis === actionAxisA ? actionAxisB : actionAxisA;

    const rotationAxisOffset = cubePosition_g[rotationAxisName];

    let rotationDirection: number;

    if (actionAxis === actionAxisA) {
        rotationDirection =
            (actionPosition[actionAxisA] > 0 ? 1 : -1) *
            (cubePosition_g[faceAxis] > 0 ? 1 : -1);
    } else {
        rotationDirection =
            (actionPosition[actionAxisB] > 0 ? -1 : 1) *
            (cubePosition_g[faceAxis] > 0 ? 1 : -1);
    }

    return {
        rotationAxisName,
        rotationAxisOffset,
        rotationDirection,
    };
};

const getRandownRotationData = (
    cubes: (Group<Object3DEventMap> | null)[]
): RotationData | undefined => {
    const randomGroup = getRandomElement(cubes);

    if (!randomGroup) {
        return;
    }

    const cube = randomGroup.children[0];
    if (!cube) {
        return;
    }

    const faces = cube.children;
    if (faces.length === 0) {
        return;
    }

    const cubePosition_g = new Vector3();
    cube.getWorldPosition(cubePosition_g);

    const axes: XYZ[] = ['x', 'y', 'z'];

    const rotationAxisName = getRandomElement(axes);

    const rotationAxisOffset = cubePosition_g[rotationAxisName];

    const rotationDirection = Math.random() < 0.5 ? 1 : -1;

    return {
        rotationAxisName,
        rotationAxisOffset,
        rotationDirection,
    };
};

const getRandomElement = <T,>(arr: T[]): T => {
    return arr[Math.round(Math.random() * (arr.length - 1))];
};

const getAnimationFromRotationData = (
    cubesRef: (Group<Object3DEventMap> | null)[],
    rotation: RotationData,
    duration: number = 0.5
): RotationAnimation => {
    const { rotationAxisName, rotationAxisOffset, rotationDirection } =
        rotation;

    const layer = getRotationLayer(
        rotationAxisName,
        rotationAxisOffset,
        cubesRef
    );

    const initialQuaternions = layer.map((group) =>
        group ? group.quaternion.clone() : new Quaternion()
    );

    const targetQuaternion = new Quaternion();
    const rotationAngle = (Math.PI / 2) * rotationDirection;
    const rotationAxis = new Vector3(
        rotationAxisName === 'x' ? 1 : 0,
        rotationAxisName === 'y' ? 1 : 0,
        rotationAxisName === 'z' ? 1 : 0
    );
    targetQuaternion.setFromAxisAngle(rotationAxis, rotationAngle);

    return {
        layer,
        initialQuaternions,
        targetQuaternion,
        progress: 0,
        duration,
        rotation,
    };
};

const getRotationLayer = (
    rotationAxisName: XYZ,
    rotationAxisOffset: number,
    cubes: (Group<Object3DEventMap> | null)[]
): (Group<Object3DEventMap> | null)[] => {
    const peers = cubes.filter((group) => {
        const peerCube = group?.children[0];
        if (!peerCube) {
            return false;
        }
        const peerCubePosition_g = new Vector3();
        peerCube.getWorldPosition(peerCubePosition_g);
        return (
            Math.abs(
                peerCubePosition_g[rotationAxisName] - rotationAxisOffset
            ) < 0.001
        );
    });

    return peers;
};
