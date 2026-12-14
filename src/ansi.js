// CSI (Control Sequence Introducer) starts ANSI style and cursor commands.
const CSI = '\x1b[';

function escapeSequence(command, parameters = '') {
    return `${CSI}${parameters}${command}`;
}

// Style codes are separated by semicolons; each style stays active until changed.
// For example, 40 selects a black background and 97 selects bright white text.
export function textStyle(...codes) {
    return escapeSequence('m', codes.join(';'));
}

// ANSI cursor coordinates start at row 1, column 1.
export function moveCursorTo(row, column) {
    return escapeSequence('H', `${row};${column}`);
}

export const RESET_STYLE = textStyle(0);
export const CURSOR_HOME = escapeSequence('H');
export const CLEAR_SCREEN = escapeSequence('J', 2);

// Private mode 25 controls cursor visibility without changing its position.
export const HIDE_CURSOR = escapeSequence('l', '?25');
export const SHOW_CURSOR = escapeSequence('h', '?25');
