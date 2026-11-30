/**
 * The Learn screens are laid out with the pixel sizes measured on the reference
 * design, converted to container-query units of the page (so they keep the
 * reference proportions on any screen width). `unit(W)` takes the width of the
 * reference panel the numbers were measured on.
 */
export const unit = (width: number) => (px: number) => `${((px / width) * 100).toFixed(3)}cqw`;

/** Negative version, e.g. for overlaps. */
export const neg = (value: string) => `-${value}`;

/** Width of the reference panel the lesson-player sizes were measured on. */
export const PLAYER_W = 243;
