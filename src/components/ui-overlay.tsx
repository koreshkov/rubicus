import { Html } from '@react-three/drei';

export const UiOverlay = ({ children }: { children?: React.ReactNode }) => {
    return (
        <Html
            position={[1.5, 1, 0]}
            // transform
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
            }}
        >
            <div className="content">{children}</div>
        </Html>
    );
};
