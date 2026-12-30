# Line Tracking Simulator

**[Open the simulator](https://nic816.github.io/Line-Tracking-Simulator/)** · Runs in a browser. No robot, account or installation needed.

Why does a robot zigzag when it tries to follow a black line? Watch a SPIKE Prime robot take the same bend three times. Then change one number and see what happens.

## Your first three runs

The simulator opens in **free practice**. Press **Start** to drive immediately, or open **Guide** for a short lesson. Closing the guide without picking an example returns you to the same run.

1. Open **Guide**, read the examples and choose **1 · Go straight**. Predict what will happen, then press **Start**.
2. When the robot pauses, read the message above the track. Look at the green trail and the two sensor readings.
3. Select **Next lesson**, then **Start**. After the third run, choose **Try it yourself**. Lower Kd by one and run again.

| Lesson | Kp | Kd | What to watch |
| --- | ---: | ---: | --- |
| 1 · Go straight | 0 | 0 | Both sensors can see white after the robot misses the bend. Why is the error zero? |
| 2 · Steer with Kp | 4 | 0 | The robot turns towards the line. Does it swing too far? |
| 3 · Add Kd | 4 | 11 | The robot reacts to how the error changes. Does the trail look smoother? |

Each lesson starts on the oval with two sensors, 32% drive speed and an 8 mm offset. The last two lessons compare four simulated seconds. The guide counts a **side switch** when the error goes from above +5 to below −5, or the reverse. Small changes near zero do not count.

## Explore on your own

- **Dark mode** and **Light mode** switch the page and graph colours. The mat stays white. Your browser remembers your choice when local storage is available.
- **Guide → Try a preset in free practice** changes Kp and Kd and resets the run while keeping your track, sensors and speed.
- **Start** runs the current settings. **Pause** freezes the readings. **Reset** clears the trail and graph and returns to the starting offset.
- **Free practice** lets you keep experimenting without lesson pauses. Adjusting a setting like Kp or moving the robot also leaves the guide.
- **Drive speed** changes how fast the robot moves. **Playback** changes how fast you watch. Try 0.4× to catch a turn.
- **3D table** lets you drag the robot or tap the mat to place it. Drag the mat to rotate the camera. **Follow robot** gives a close-up. **Top view** looks straight down on the same 3D robot. The coloured circles mark the sensor readings. Zoom in and drag the mat to pan, or use **Reset view** to see the full track.
- Try the winding loop or square. If you lose the line, reset and reduce drive speed before changing the gains.

## Read the sensors

A lower reflection means darker ground. The blue marker is on the left and the orange marker is on the right. With 4, 6 or 8 sensors, the robot averages the readings on each side.

| Error (left minus right) | What it means |
| --- | --- |
| Positive | The right side is darker. |
| Negative | The left side is darker. |
| Zero | Both sides read the same. Check the trail because both sensors might be off the line. |

The graph shows the last eight simulated seconds. Ask students to predict the next turn before pressing **Resume**. The teacher section inside **Guide** includes discussion questions.

## From readings to code

**Kp** sets how strongly the robot responds to the current error. **Kd** sets how strongly it responds to the change since the last reading.

```python
# One control step after reading both sensors
error = left_reflection - right_reflection
P = Kp * error
D = Kd * (error - previous_error)
correction = P + D
previous_error = error
```

For example, with readings of 50 and 40, the error is 10. If the previous error was 8, the change is 2. With Kp = 4 and Kd = 11, the command is 40 + 22 = **62°/s to the right**.

The simulator repeats this calculation every 20 ms and limits the turn to ±240°/s. It uses the change per step without dividing by elapsed time. Set the previous error to the first measured error before starting the loop.

> **Before using a real robot**
> This is a teaching model. The snippet covers steering only. A working robot also needs sensor and motor setup, a timed loop and a drive command. Check your own readings on black and white, start slowly and retune for your sensor spacing, lighting and wheel grip.

## Run locally or contribute

Open `index.html` directly, or press F5 in VS Code with Edge or Chrome. No build step or backend is required. If the 3D view is unavailable, Top view falls back to a simplified 2D diagram.

| File | Purpose |
| --- | --- |
| `index.html` and `styles.css` | Page, lesson controls and layout |
| `simulator.js` | Guided runs, controller, motion, sensors, graph and 2D fallback |
| `table.js` and `technic-l.js` | 3D rendering and compressed robot model |

Before publishing, test the guide, manual practice, camera switching and all 12 track and sensor combinations. GitHub Pages publishes from the root of `main`.

## Credits

Nicholas created this independent classroom project with design and coding assistance from ChatGPT. The project is not affiliated with or endorsed by the LEGO Group.

Nicholas modelled the Technic L base from LauXiao’s building instructions. The 3D model is simplified and scaled to 112 mm wheel spacing. The coloured markers show simulated reading points, which can differ from the sensor housings. Extra sensors are virtual. Both views use the same controller.

The 3D view uses [Three.js r160](vendor/LICENSE) under the MIT licence.
