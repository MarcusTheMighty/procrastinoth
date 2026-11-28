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
The title screen shows a live p5.js animation of Procrastinoth (monster.js, p5.js 1.9.0 from cdnjs) instead of the static render. The image is the Magnific still, a more detailed painterly version of the original with the same composition, pixelated in code: its pixels live as base64 RGB grid data in pixel-base.js (288 px across) and are drawn as crisp square pixels with smoothing off, so the title reads as the original image in pixels. The stills carry the detail, the code carries the pixels and the motion. Nothing is drawn from the static image at runtime. The living overlays are rebuilt from the pixel base's own pixels, so the whole scene reads as one style and nothing looks like a flat sticker on the painting: each eye is the painted eye's own cream and dark pupil rearranged in place (the pupil shifts in whole-pixel saccades, the lid is flesh sampled from the mass above the eye, the highlight rides with the pupil), each book is a patch sampled from a real book in the still, each loose page a patch of the still's own paper, each dust mote a fleck of the room's own light. The two large eyes and six prominent small ones are drawn at positions measured from the still. The eyes are menacing, not googly: hooded heavy upper lids, slight asymmetry, long unblinking stares, slow deliberate blinks, quick pupil saccades tracking the cursor, glances aside every 6 to 13 seconds, and pupils that dilate when the cursor lingers near the creature; the smaller eyes pulse faintly so the mass feels like it is watching from everywhere. Pixel books and loose pages drift and tumble through the air; dust motes wander; the window light breathes and the lamp glow flickers almost imperceptibly; the whole scene breathes slow and uneven, like a living thing watching and waiting, under a subtle dark vignette. The tentacles sway too: a slow sine warp of the base's own pixels in the creature's region (at most 2 cells, 9-11 second period), so the mass wriggles while the room, desk, window and eyes stay still. Capped at 30 frames per second, pixel density capped at 1.5, and it pauses when the title screen is hidden. If p5.js cannot load, the original static image is shown instead as a fallback.

## Ending scenes
The four ending steps use live p5.js scenes (endings.js) built from the same pixelated Magnific still as the title, because the original ending images (Failedoutcome.webp, Success.webp, Secret ending.webp) were never in the project folder and their `<img>` slots were broken. Each scene transforms the pixel base by its ending: failure darkens the room, kills the window light, and zooms slowly in as the creature closes in, its pupils dilating and locking on with no glances; success closes the creature's eyes one by one while warm light returns, the still fades into warm light, and the creature breaks apart into rising pixel motes coloured from the still itself; the secret ending fades the still to a faint ghost over a bright clear background, leaving the room bright with the last motes rising; the procrastination loop slowly turns the whole pixel scene while books and a ring of eyes orbit the room restlessly (the orbiting eyes are transplanted from a real painted eye in the still). The eyes, books, pages, and motes in every ending are rebuilt from the base's own pixels, as on the title, so no ending reads as flat stickers on the painting. The tentacles sway in every ending too, by the same sine warp of the base's pixels (fading as the creature dissolves in the success scene). Each scene runs only while its story segment is active and pauses otherwise.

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
