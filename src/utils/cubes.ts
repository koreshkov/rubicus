type Cube = {
    position: [number, number, number];
    size: [number, number, number];
    radius: number;
    faces: Cube[];
    color: string;
};

const colors = {
    red: '#C41E3A',
    orange: '#FF5800',
    yellow: '#FFD500',
    white: '#FFFFFF',
    green: '#009E60',
    blue: '#0051BA',
    black: '#000000',
};

const getCubes = (itemSize: number, itemsPerSide: number) => {
    const sideSize = itemSize * itemsPerSide;

    const cubes: Cube[] = [];

    for (let x = 0; x < itemsPerSide; x++) {
        for (let y = 0; y < itemsPerSide; y++) {
            for (let z = 0; z < itemsPerSide; z++) {
                const cubePosition = {
                    x: x * itemSize - sideSize / 2 + itemSize / 2,
                    y: y * itemSize - sideSize / 2 + itemSize / 2,
                    z: z * itemSize - sideSize / 2 + itemSize / 2,
                };

                const cubeSize = itemSize * 0.99;
                const faces: Cube[] = [];

                const faceSize = itemSize * 0.9;
                const faceThickness = itemSize * 0.02;
                const facesRadius = faceThickness * 0.5;

                if (x === 0) {
                    faces.push({
                        position: [-(cubeSize * 0.5), 0, 0],
                        size: [faceThickness, faceSize, faceSize],
                        radius: facesRadius,
                        faces: [],
                        color: colors.green,
                    });
                }

                if (x === itemsPerSide - 1) {
                    faces.push({
                        position: [cubeSize * 0.5, 0, 0],
                        size: [faceThickness, faceSize, faceSize],
                        radius: facesRadius,
                        faces: [],
                        color: colors.blue,
                    });
                }

                if (y === 0) {
                    faces.push({
                        position: [0, -(cubeSize * 0.5), 0],
                        size: [faceSize, faceThickness, faceSize],
                        radius: facesRadius,
                        faces: [],
                        color: colors.yellow,
                    });
                }

                if (y === itemsPerSide - 1) {
                    faces.push({
                        position: [0, cubeSize * 0.5, 0],
                        size: [faceSize, faceThickness, faceSize],
                        radius: facesRadius,
                        faces: [],
                        color: colors.white,
                    });
                }

                if (z === 0) {
                    faces.push({
                        position: [0, 0, -(cubeSize * 0.5)],
                        size: [faceSize, faceSize, faceThickness],
                        radius: facesRadius,
                        faces: [],
                        color: colors.orange,
                    });
                }

                if (z === itemsPerSide - 1) {
                    faces.push({
                        position: [0, 0, cubeSize * 0.5],
                        size: [faceSize, faceSize, faceThickness],
                        radius: facesRadius,
                        faces: [],
                        color: colors.red,
                    });
                }

                cubes.push({
                    position: Object.values(cubePosition) as [
                        number,
                        number,
                        number,
                    ],
                    size: [cubeSize, cubeSize, cubeSize],
                    radius: cubeSize * 0.05,
                    faces,
                    color: colors.black,
                });
            }
        }
    }

    return cubes;
};

export { getCubes };
