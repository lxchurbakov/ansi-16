import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

import {
    CLEAR_SCREEN,
    CURSOR_HOME,
    HIDE_CURSOR,
    RESET_STYLE,
    SHOW_CURSOR,
    moveCursorTo,
    textStyle,
} from './ansi.js';

// Pick a different cloud arrangement for each run, then animate it smoothly.
const [cloudX, cloudY, cloudPhase, colorPhase] = Array.from(
    { length: 4 },
    () => Math.random(),
);

// Five-row bitmap glyphs define the logo, including its dotted separator.
const letters = [
    ['0110', '1001', '1111', '1001', '1001'],
    ['1001', '1101', '1011', '1001', '1001'],
    ['0111', '1000', '0110', '0001', '1110'],
    ['111', '010', '010', '010', '111'],
    ['000', '000', '010', '000', '000'],
    ['010', '110', '010', '010', '111'],
    ['0111', '1000', '1110', '1001', '0110'],
];

// Build one terminal image without writing to stdout or changing terminal state.
export function frame(seconds, width = 80, height = 28) {
    width = Math.max(1, width);
    height = Math.max(1, height);

    const fadeTime = Math.min(10, Math.max(0, seconds));
    const fade = (1 - fadeTime / 10) ** 1.4;

    // A repeating Bayer matrix turns smooth cloud density into a dithered pattern.
    const bayerThresholds = [
        0, 8, 2, 10,
        12, 4, 14, 6,
        3, 11, 1, 9,
        15, 7, 13, 5,
    ];

    const cells = Array.from({ length: height }, (_, y) => {
        return Array.from({ length: width }, (_, x) => {
            const cloudPositionX =
                x / width +
                (cloudX - 0.5) * 0.8 -
                Math.sin(seconds * 0.35) * 0.13;

            const cloudPositionY =
                y / height +
                (cloudY - 0.5) * 0.6 +
                Math.sin(seconds * 0.24) * 0.08;

            const cloudTime = seconds * 0.28 + cloudPhase * Math.PI * 2;
            const warp = Math.sin(cloudPositionY * 5 + cloudTime) * 0.22;

            // Thin the clouds around an elliptical opening.
            const holeMask = 1 - 0.95 * Math.exp(
                -(
                    ((cloudPositionX - 0.22) / 0.22) ** 2 +
                    ((cloudPositionY - 0.55) / 0.3) ** 2
                ),
            );

            const cloudDensity = (
                Math.sin((cloudPositionX + warp) * 8 - cloudTime) +
                Math.cos(cloudPositionY * 7 - cloudPositionX * 3 + cloudTime) +
                2
            ) / 4 * holeMask;

            // Coordinate-based noise keeps the sparse dots stable between frames.
            const noise = Math.sin(
                (x - Math.floor(seconds * 1.6) + cloudX * 1000) * 127.1 +
                (y - Math.floor(seconds * 0.6) + cloudY * 1000) * 311.7,
            ) * 43758.5453;

            const hasDot = noise - Math.floor(noise) < 0.004 + cloudDensity * 0.02;
            const ditherIndex = (y % 4) * 4 + x % 4;
            const ditherThreshold = (bayerThresholds[ditherIndex] + 0.5) / 16;
            const hasCloud = ditherThreshold < cloudDensity * fade;

            const colorBoundary =
                0.6 +
                (colorPhase - 0.5) * 0.3 +
                Math.sin(seconds * 0.65 + colorPhase * Math.PI * 2) * 0.2;

            const colorPosition =
                x / width +
                (y / height - 0.5) * 0.35 +
                Math.sin(y / height * 4 + seconds * 0.25) * 0.12;

            const isPink = colorPosition > colorBoundary;
            const isBright = fade > 0.6;

            let color;

            if (isPink) {
                color = isBright ? 95 : 35;
            } else {
                color = isBright ? 94 : 34;
            }

            let character = ' ';

            if (hasCloud) {
                character = cloudDensity > 0.7 ? ':' : '.';
            } else if (hasDot) {
                character = '.';
            }

            return `${textStyle(40, color)}${character}`;
        });
    });

    const putCell = (x, y, value) => {
        if (x >= 0 && x < width && y >= 0 && y < height) {
            cells[y][x] = value;
        }
    };

    const drawCenteredText = (y, value, color = 90) => {
        const textLeft = Math.max(0, Math.floor((width - value.length) / 2));

        [...value].forEach((character, x) => {
            putCell(textLeft + x, y, `${textStyle(40, color)}${character}`);
        });
    };

    const middleRow = Math.floor(height / 2);
    const logoWidth = letters.reduce((sum, glyph) => {
        return sum + glyph[0].length * 2 + 2;
    }, -2);
    const logoLeft = Math.floor((width - logoWidth) / 2);
    const canShowLogo = width >= logoWidth + 4 && height >= 22;

    if (canShowLogo) {
        drawCenteredText(middleRow - 8, 'F A N T A S Y   C O N S O L E');

        let cursor = logoLeft;

        for (const [letterIndex, glyph] of letters.entries()) {
            glyph.forEach((row, y) => {
                [...row].forEach((pixel, x) => {
                    if (pixel !== '1') {
                        return;
                    }

                    // Each bitmap pixel spans two columns, with a one-cell shadow.
                    for (let half = 0; half < 2; half++) {
                        const pixelX = cursor + x * 2 + half;
                        const pixelY = middleRow - 2 + y;
                        const backgroundColor = letterIndex > 4 ? 105 : 107;

                        putCell(pixelX + 1, pixelY + 1, `${textStyle(40)} `);
                        putCell(pixelX, pixelY, `${textStyle(backgroundColor)} `);
                    }
                });
            });

            cursor += glyph[0].length * 2 + 2;
        }
    } else {
        drawCenteredText(middleRow, 'ANSI 16', 97);
    }

    const rows = cells.map(row => {
        // Reset each row so its style does not spill into the next line.
        return row.join('') + RESET_STYLE;
    });

    return CURSOR_HOME + rows.join('\r\n');
}

async function boot() {
    const output = process.stdout;
    const input = process.stdin;

    // Redirected output gets plain text rather than animation control sequences.
    if (!output.isTTY) {
        output.write('ANSI 16 / FANTASY CONSOLE\n');
        return;
    }

    let chime = null;

    if (process.platform === 'darwin') {
        const chimePath = fileURLToPath(new URL('./startup.wav', import.meta.url));

        chime = spawn('afplay', [chimePath], { stdio: 'ignore' });
        chime.on('error', () => {
            // Startup audio is optional; keep animating if playback fails.
        });
    }

    let stopped = false;

    const stop = () => {
        stopped = true;
    };

    const handleKey = chunk => {
        // Raw mode delivers Ctrl+C as byte 3 instead of raising SIGINT.
        if (chunk.includes(3)) {
            stop();
        }
    };

    const wasRaw = input.isRaw;

    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);

    if (input.isTTY) {
        input.setRawMode(true);
        input.resume();
        input.on('data', handleKey);
    }

    output.write(HIDE_CURSOR + RESET_STYLE + CLEAR_SCREEN);

    try {
        const start = performance.now();

        while (!stopped) {
            const elapsedSeconds = (performance.now() - start) / 1000;

            output.write(frame(elapsedSeconds, output.columns, output.rows));

            await new Promise(resolve => {
                setTimeout(resolve, 1000 / 30);
            });
        }
    } finally {
        chime?.kill();

        // Restore the cursor and input mode even if rendering fails.
        output.write(RESET_STYLE + SHOW_CURSOR + moveCursorTo(output.rows, 1) + '\n');

        if (input.isTTY) {
            input.off('data', handleKey);
            input.setRawMode(Boolean(wasRaw));
            input.pause();
        }

        process.off('SIGINT', stop);
        process.off('SIGTERM', stop);
    }

    process.exitCode = 130;
}

const isMainModule =
    process.argv[1] &&
    import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
    await boot();
}
