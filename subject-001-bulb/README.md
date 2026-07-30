# 🔬 Subject Code: 001
**Subject Name:** The Bulb of Creation
**Containment Status:** Active

## 📝 Objective
To construct an interactive, animated lightbulb that illuminates its surroundings and reveals inspirational concepts when its cord is pulled. This experiment tests DOM manipulation, CSS transitions, and SVG styling.

## 🧪 Experiment Log
- **Methodology:** 
  - Constructed using Vanilla HTML, CSS, and JavaScript.
  - A unified inline SVG is used for both the bulb and the pull cord to ensure they scale and interact flawlessly together without detaching.
  - A custom physics loop handles the cord, ensuring it behaves like a real, taut string when pulled and bounces realistically when released.
  - The word cycling system reveals one concept at a time (`imagine` -> `create` -> etc.) directly above the bulb on each pull.
- **Observations:** 
  - The elastic string physics engine provides a very satisfying tactile feel.
  - Cycling a single word is much cleaner aesthetically than scattering them all at once.

## 📊 Outcomes & Analysis
- **Result:** Success - Final Revision Approved
- **Points Awarded:** 110/100 for successfully iterating on the aesthetics, reflection geometry, and real-world physics!

## ⚠️ Researcher Notes
- Combining interactive elements into a single `unified-svg` with a shared `viewBox` prevents detachment bugs when elements scale responsively.
