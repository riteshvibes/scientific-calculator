# Orbit Scientific Calculator

A clean, responsive scientific calculator with a dark interface. It runs entirely in the browser with HTML, CSS, and vanilla JavaScript.

## Features

- Basic arithmetic and live result preview for easy calulations
- Trigonometric, logarithmic, exponential, power, root, and factorial operations
- Degrees and radians modes
- Memory controls: **MC**, **MR**, **M+**, and **M−**
- Copy result to the clipboard
- Keyboard controls and backspace support
- Responsive layout for desktop and mobile

## Run locally

Open `index.html` directly in a browser, or serve the project with any local static server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `0–9`, `.`, `+`, `-`, `*`, `/`, `^`, `%`, `(`, `)` | Enter the expression |
| `Enter` or `=` | Calculate |
| `Backspace` | Delete the last character |
| `Escape` or `Delete` | Clear the calculator |

Hold `Shift` while selecting a scientific function to use its inverse or alternate operation.
