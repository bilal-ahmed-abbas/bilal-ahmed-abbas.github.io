---
title: Automated guided vehicle with a neural network
org: London South Bank University
role: BEng (Hons) Computer Engineering, final-year project
period: Final year, 2019 to 2021
order: 4
summary: A GPS-guided vehicle steered by a small neural network, built on an Arduino. The firmware, training data and Android app are public, so the exhibit on this site runs the real network.
skills:
  - Embedded C++
  - Neural networks
  - GPS and sensor fusion
  - Android companion app
  - Project planning
exhibits:
  - agv
evidence:
  - label: Result
    value: First Class
    source: Main site
  - label: Hardware
    value: Arduino Mega 2560, HMC5883L compass, TinyGPS++, servo-mounted ultrasonic sensor, Bluetooth
    source: Firmware
  - label: Network
    value: 2 inputs, 5 hidden, 5 outputs, sigmoid, learning rate 0.0076, momentum 0.024
    source: Firmware
  - label: Training set
    value: 25 hand-labelled patterns, one-hot targets
    source: Firmware
  - label: Port accuracy
    value: 24 of 25 on every seed tried, always missing the 29 cm stop pattern
    source: Port in this repository
  - label: Committed training log
    value: 41 checkpoints, best 19 of 25, against an earlier revision of the targets
    source: Log in the repository
links:
  - label: Repository
    href: https://github.com/bilibilal1/AGV
  - label: The exhibit
    href: https://bilal-ahmed-abbas.github.io/showcase/exhibits/agv/
---

## Context

My final-year project was an automated guided vehicle: a four-wheeled chassis
driven by an Arduino Mega 2560, steered by GPS and a magnetometer, with an
ultrasonic sensor on a servo for collision avoidance and a Bluetooth link to a
companion Android app.

A small neural network sat in the middle of it. An ultrasonic reading went in,
and one of five actions came out: stop, back, left, right or forward.

## What the code shows

The firmware, the training data and the Android app are public, so
[the exhibit](/showcase/exhibits/agv/) ports the network line for line and
trains it in the browser. Reading the original code closely turned up three
things worth knowing.

**The network was bigger than the problem.** It has two inputs, but the firmware
only ever writes the first one. `input_A_toCell` is set to 0 and never
incremented, so the second input stays at zero during training and while
driving. Its five weights still receive gradient updates and grow to large
values, and they can never change an output. The training data agrees: the
first sensor column alone determines every target.

**Training never reached 25 of 25.** The port reaches 24 of 25 on every seed
tried, and the miss is always the same pattern: a 29 cm reading that should mean
stop and is classified as right. That band is 3 cm wide, sitting between forward
at 26 cm and right at 32 cm. The input weights saturate, because the weight
update multiplies by raw centimetres while the forward pass reads metres.

**The committed log tells a different story.** The training log in the
repository plateaus at 19 of 25. Its targets differ from the committed firmware
on 6 of the 25 patterns, and that earlier revision was contradictory: 25 cm
mapped to both stop and forward. The plateau is explained by the data, not by
the network.

## The part that actually kept it safe

None of the above is what stopped the vehicle hitting things. A separate
collision-avoidance routine reverses and stops the car on any reading under 12
inches, then latches a stop until the next Bluetooth command. It defaults to
off, and it reads the same sensor as the network. Its threshold, about 30 cm,
sits above the network's entire forward band, so with collision avoidance
switched on, a forward decision always coincides with an interlock stop.

## What I would change

Feed the network the units its gradient expects, or raise the learning rate to
match. Either way the stop band becomes learnable. And keep the safety layer
exactly where it is: deterministic, boring, and outside the clever part.
