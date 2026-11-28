# The Call of Procrastinoth

## Project Description
The Call of Procrastinoth is an interactive story project that guides the user through a narrative of battling procrastination to complete a coding project. The project simulates choices that lead to different outcomes, demonstrating the impact of staying focused versus falling into procrastination.

## Gamification systems
A HUD at the top of every screen tracks the run. The story text and segment flow are unchanged; the systems below give every choice a cost.

- **Focus meter (0-100, starts at 70):** coding and staying focused build Focus (+5 to +10); research and organizing are neutral (0 to -5); distractions such as social media, YouTube, phone notifications, and reading comments drain Focus (-10 to -15); good breaks like stretching or coffee restore +5 Focus, while aimless breaks cost -10 Focus. If Focus reaches 0, the run ends in failure.
- **Deadline clock (8 hours, 480 minutes):** every choice costs in-game time. Focused choices cost 15-30 minutes, neutral choices 30 minutes, and distractions 60-120 minutes. If time runs out before the project is finished, the run ends in failure.
- **Breaks counter:** the HUD also counts breaks taken, including good ones. Escaping the procrastination loop reduces the count by 1.
- **Secret ending:** finishing the project with Focus at 80 or higher banishes Procrastinoth completely and shows the secret ending. Finishing below 80 shows the standard success ending.
- **Loop escape:** escaping the procrastination loop is no longer a flat dice roll. The chance is 0.3 + (Focus / 200), capped at 0.8, so staying focused makes escape more likely. A failed escape costs 10 Focus.
- **Music:** an adaptive original score (see Music below) replaces the old audio file, which was missing from the project folder and never played.

## Title animation
The title screen shows a live p5.js animation of Procrastinoth (monster.js, p5.js 1.9.0 from cdnjs) instead of the static render. The sketch is a procedural digital version of the whole original image, not just the creature: the study room with a window, panes and blinds upper left and cold pale light falling across the scene in a shaft, a desk across the bottom with a chair back, stacks of books, a desk lamp with a warm glow low left, a pencil cup and papers, and books and loose pages drifting through the air at different depths. The creature looms over the desk exactly as in the original art: a dark smoky mass with a dense fibrous texture, two large cream eyes close together staring at the viewer, about forty eyes of many sizes across the mass and along the tentacles, and thirty long curling tentacles, half passing behind the mass and half crossing in front of it. The creature is alive in its motion: the mass breathes slow and uneven, the fibrous texture shifting with each breath; each tentacle moves at its own rhythm, some slow and heavy, some quick and curious, curling and uncurling out of step; pupils track the cursor in quick saccades rather than smooth gliding, blinks come at irregular intervals, and the large eyes sometimes glance aside briefly before returning to the viewer; books tumble, dust motes wander, the window light breathes faintly and the lamp glow flickers almost imperceptibly. Capped at 30 frames per second, pixel density capped at 1.5, and it pauses when the title screen is hidden. If p5.js cannot load (for example offline), the original static image is shown instead.

## Ending scenes
The four ending steps use live p5.js scenes (endings.js) in the same room composition and visual language as the title, because the original ending images (Failedoutcome.webp, Success.webp, Secret ending.webp) were never in the project folder and their `<img>` slots were broken. Each scene transforms the room by its ending: failure darkens the room and the creature closes in, its pupils dilating, its tentacles reaching, its breathing quickening; success weakens and dissolves the creature, its eyes closing one by one, its tentacles drooping, while warm light returns to the room; the secret ending shows the room clear and bright with the creature gone, the last motes rising; the procrastination loop keeps the books and eyes circling restlessly around the creature. Each scene runs only while its story segment is active and pauses otherwise.

## Technologies Used
- **HTML**: For structuring the content of the interactive story.
- **CSS**: For styling the visual aspects of the project to enhance user experience.
- **JavaScript**: For adding interactivity and handling the logic behind the choices and outcomes.
- **WebP Images**: Used for the visual representation of different outcomes to make the story more engaging.

## Why These Technologies?
- **HTML** is essential for creating the structure of web pages and is the backbone of web content.
- **CSS** allows for designing and improving the aesthetics of the project, making it more visually appealing and user-friendly.
- **JavaScript** adds dynamic functionality, making the story interactive and responsive to user choices.
- **WebP Images** are used because of their efficient compression and quality, which ensures fast loading times without compromising visual fidelity.

## Experience Working on This Project
Working on this project was a fascinating experience that allowed me to combine storytelling with web development. I enjoyed creating different narrative paths and seeing how the choices led to various outcomes. It was particularly rewarding to implement JavaScript to handle the decision-making process, ensuring that each choice dynamically changed the content displayed to the user.

## Most Interesting Topic and Application
The most interesting topic from the course was understanding how to use JavaScript to manipulate the DOM (Document Object Model). This knowledge was directly applied in the project to show and hide different sections of the story based on user interactions. The use of event listeners and functions to manage the story's flow was an excellent way to apply what I learned in a practical, creative project.

## Conclusion
This project provided a great opportunity to integrate multiple web development skills and create a cohesive, interactive experience. It underscored the importance of planning and logic in coding, especially in projects with multiple potential outcomes.

## Music

- **Adaptive score** (three 80-second seamless loops, original compositions, source `compose_stems.py`): Bed, the calm base that always plays (low detuned drone, brown-noise air, the sparse original four-note bell motif A - C - E - D, soft heartbeat); Tension, a dissonant shimmer that fades in as Focus falls; Doom, a low pulsing cluster with a faster heartbeat that fades in when time runs low, Focus is critical, or the player is stuck in the loop. Files: `Procrastinoth Bed`, `Procrastinoth Tension`, and `Procrastinoth Doom` as `.mp3` and `.ogg` (OGG loops gaplessly; MP3 is the fallback). The motif is written in the spirit of the eerie Annihilation score, not a copy of it.
- The stems are wired in through three `<audio>` elements in `index.html`, with an adaptive controller that reads Focus, time left, and the active segment from the page every half second and crossfades the volumes. Browsers block autoplay with sound, so all three stems start together on the player's first tap or click. A Mute music button in the HUD mutes all three.
- The old single-loop `Procrastinoth Theme` files are superseded and kept in the folder only as a fallback. The original music reference (Ben Salisbury & Geoff Barrow - Annihilation.mp3) was never in the Drive folder, so it was removed in the rework and replaced by this original score.
