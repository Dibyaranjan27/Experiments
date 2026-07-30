# 🔬 Subject Code: 001
**Subject Name:** The Bulb of Creation
**Containment Status:** Active

## 📝 Objective
To construct an interactive, animated lightbulb that illuminates its surroundings and reveals inspirational concepts when its cord is pulled. This experiment tests DOM manipulation, CSS transitions, and SVG styling.

## 🧪 Experiment Log
- **Methodology:** 
  - Constructed using Vanilla HTML, CSS, and JavaScript.
  - An inline SVG is used for the bulb and the pull cord.
  - CSS custom properties (variables) are used to seamlessly toggle between a dark `#111` state and a warm `#fbf5e6` state.
  - JavaScript listens for `mousedown`/`touchstart` and `mouseup`/`touchend` events on the cord to simulate pulling mechanics.
- **Observations:** 
  - The cord stretching animation adds a satisfying tactile feel.
  - Revealing the words `imagine, create, innovation, inspire, enjoy` around the bulb creates a sense of discovery when the light turns on.

## 📊 Outcomes & Analysis
- **Result:** Success
- **Points Awarded:** 100/100 for successfully combining aesthetics and interactivity.

## ⚠️ Researcher Notes
- SVG coordinates require careful tuning when simulating physical stretching (the cord).
- Future iterations could add sound effects (a subtle click) when the state toggles.
