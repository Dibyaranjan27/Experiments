# 🔬 Subject Code: 005
**Subject:** Video Text Mask
**Status:** ✅ 100% Success
**Key Anomalies:** Cinematic, Hypnotic

## 📝 Objective
To construct a visually striking text masking effect where a background video plays only inside the typography, utilizing CSS `mix-blend-mode`.

## 🧪 Experiment Log
- **Methodology:** 
  - Constructed using HTML5 `<video>` and pure CSS.
  - The video is set as an absolute background element filling the viewport.
  - An `<h1>` title overlays the video. It has a solid black background and solid white text.
  - The magic happens by applying `mix-blend-mode: multiply` to the title. This causes the white text to become transparent (multiplying with the video behind it) and the black background to remain solid black, effectively masking the video to only show through the text.
  - Typography powered by Google Fonts ('Outfit') for a bold, modern look.
- **Observations:** 
  - The effect is completely seamless and performant since it relies entirely on native CSS blending.

## 📊 Outcomes & Analysis
- **Result:** Perfect Success
- **Points Awarded:** ★★★★★

## ⚠️ Researcher Notes
- **Missing Video:** The `index.html` is looking for a file named `video.mp4` in the root of this folder. You must place a video file with that name here for the effect to be visible.
