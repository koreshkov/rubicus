import { Html } from '@react-three/drei';

export const DebugOverlay = ({ children }: { children?: React.ReactNode }) => {
    return (
        <mesh>
            <Html position={[0, 0, 0]}>
                <div className="content">{children}</div>
            </Html>
        </mesh>
    );
};
