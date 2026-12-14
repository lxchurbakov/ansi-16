# ANSI-16 idea

ANSI-16 is a small fantasy console that lives in a terminal. The idea is to make
simple games and interactive experiments using a grid of characters, the
terminal's 16 ANSI colors, and keyboard input.

It should feel like a tiny computer with its own personality: a recognizable
startup screen and a playful visual style. The terminal is the screen, and
its limitations become part of the design.

## The visual language

Characters, spaces, and foreground and background colors are the building blocks.
They can form text, chunky sprites, menus, landscapes, and animated patterns.
Dithering can suggest gradients and textures while staying within a small palette.

The “16” refers to the standard ANSI color palette. The exact shades depend on the
user's terminal theme, so the visual identity should come from shapes, contrast,
and movement as well as color.

## The intended experience

The longer-term direction is a small environment where someone can start the
console, choose a game or experiment, and interact with it immediately. Making
something for it should also be approachable: draw cells, read keys, update the
scene, and repeat.

Good early examples could be a tiny arcade game, an animated scene, or an
interactive toy. Each should be small enough to understand by reading its source.

## Keep it simple

- Use the terminal's character grid and ANSI colors as creative constraints.
- Favor responsive keyboard interaction and clear, readable screens.
- Keep the code human readable, with descriptive names and room between ideas.
- Add shared drawing and input helpers when a real example needs them.
- Let a few working experiments guide the design before defining a larger API.

## What exists today

The current prototype is the startup experience: an animated, dithered cloud
background, a bitmap ANSI-16 logo, and an optional startup chime on macOS.
It adapts to the terminal size, accepts Ctrl+C, and restores terminal state when
it exits. ANSI styling and cursor commands live in a separate module.

A game launcher, game runtime, and creation tools are possible next steps; they
are not implemented yet. A useful next milestone would be one small playable
game, using it to discover the minimum drawing and keyboard API the console needs.
