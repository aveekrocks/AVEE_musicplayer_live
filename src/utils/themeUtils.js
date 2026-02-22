import ColorThief from 'colorthief';

export const extractColors = async (imageUrl) => {
    return new Promise((resolve) => {
        if (!imageUrl) {
            resolve(null);
            return;
        }

        const img = new Image();
        img.crossOrigin = 'Anonymous';

        // 1. Set handlers BEFORE src to prevent race conditions
        img.onload = () => {
            try {
                // Determine if we actually have ColorThief
                // Note: Vite usually bundles default export correctly, but safe check:
                const Thievery = ColorThief.default || ColorThief;
                const colorThief = new Thievery();

                const color = colorThief.getColor(img);
                const palette = colorThief.getPalette(img, 3);

                resolve({
                    primary: color, // [r, g, b]
                    palette: palette
                });
            } catch (error) {
                console.warn('ColorThief Analysis Failed:', error);
                resolve(null);
            }
        };

        img.onerror = (e) => {
            // This happens often with YouTube images (CORS) -> Just fallback
            // console.warn('ColorThief Image Load Failed (likely CORS):', imageUrl, e);
            resolve(null);
        };

        // 2. Set src AFTER handlers
        img.src = imageUrl;

        // 3. Fallback Timeout (if image hangs)
        setTimeout(() => {
            resolve(null);
        }, 2000);
    });
};

export const rgbToString = (rgbArray) => {
    if (!Array.isArray(rgbArray) || rgbArray.length < 3 || rgbArray.some(isNaN)) {
        return '13, 251, 173'; // Default Green safety
    }
    return `${rgbArray[0]}, ${rgbArray[1]}, ${rgbArray[2]}`;
};
