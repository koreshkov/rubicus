import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { RubicusExp } from './rubicus-exp';
import { useRef } from 'react';

export function RubicusScene() {
    const rubicusRef = useRef<{ shuffle: () => void; reset: () => void }>(null);

    const onShuffleClick = () => {
        rubicusRef.current?.shuffle();
    };

    const onResetClick = () => {
        rubicusRef.current?.reset();
    };

    return (
        <>
            <Canvas camera={{ fov: 50, position: [5, 5, 5] }}>
                <Environment preset="city" background />
                <OrbitControls />
                <RubicusExp ref={rubicusRef} />
                {/* <axesHelper args={[5]} /> */}
            </Canvas>
            <div className="absolute top-0 left-0 p-4 flex flex-col gap-2 items-stretch">
                <button
                    className="px-4 py-2 rounded bg-green text-white"
                    onClick={onShuffleClick}
                >
                    Shuffle
                </button>
                <button
                    className="px-4 py-2 rounded bg-red text-white"
                    onClick={onResetClick}
                >
                    Reset
                </button>
            </div>
        </>
    );
}
