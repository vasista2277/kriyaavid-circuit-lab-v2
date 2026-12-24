// KRIYAAVID P0 lessons — bundled projection ported 2026-12-19 from
// final-build-fast/app/lessons-data.js (original lesson text, illustrative
// only, Std 3-12, no student data). 21 lessons; only #44/#48/#63 dispatch
// to safer panels in this Space, the other 18 are held (see panels.ts).

export interface Lesson {
  id: string;
  no: number;
  title: string;
  band: string;
  classes: string;
  duration: string;
  sim: string;
  objectives: string[];
  concepts: string[];
  components: string[];
  wiring: string[];
  wiringNote: string;
  thresholds: string[];
  expected: string[];
  steps: { predict: string[]; build: string[]; test: string[] };
  assessment: Array<{ question: string; answer: string }>;
  teacher: string;
  safety: string;
  accuracy: string;
  assetBlockers: string[];
  free_play: {
    enabled: boolean;
    mode: string;
    minutes: number;
    prompt: string;
    allowed_changes: string[];
    locked_safety: string[];
    reset: string;
    teacher_note: string;
  };
  evidence_mode: string;
  evidence_detail: {
    label: string;
    capture: string[];
    measured_optional: boolean;
    measured_rule: string;
    never_claim: string[];
  };
  concept_fixes: {
    add: string[];
    clarify: Array<{ concept: string; correction: string }>;
    remove: string[];
  };
}

export const LESSONS: Lesson[] = [
 {
  "id": "KV-C71-P0-01",
  "no": 1,
  "title": "Introduction to Breadboards",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "40 min",
  "sim": "ready",
  "objectives": [
   "Identify breadboard rails and connected rows",
   "Build a complete LED circuit without soldering",
   "Explain why a resistor is needed"
  ],
  "concepts": [
   "closed circuit",
   "breadboard connectivity",
   "LED polarity",
   "current limiting",
   "open vs closed circuit",
   "anode and cathode"
  ],
  "components": [
   "breadboard",
   "jumper_wires",
   "led_5mm",
   "resistor_220"
  ],
  "wiring": [
   "Simulator 5V rail -> breadboard + rail; GND -> - rail",
   "5V rail -> resistor_220 -> led_5mm anode (long leg)",
   "led_5mm cathode -> GND rail via jumper_wires"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "LED on only if supply >=3V teaching threshold and orientation=correct"
  ],
  "expected": [
   "5V+correct: LED on",
   "5V+reversed: LED off",
   "0V: LED off"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Introduction to Breadboards before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Move LED one row away and predict before reconnecting."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Which holes are already connected on a breadboard row?",
    "answer": "Holes in the same numbered row segment (teaching model; verify board layout)."
   },
   {
    "question": "What happens if LED legs are reversed?",
    "answer": "It normally stays off; reverse with power off."
   },
   {
    "question": "Why include resistor_220?",
    "answer": "To limit LED current."
   }
  ],
  "teacher": "Start with rails only; learners trace the path with a finger before power.",
  "safety": "low-voltage only; no mains/soldering; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Simulator connectivity is idealised; real boards vary by layout and worn contacts can be intermittent.",
  "assetBlockers": [],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Move the LED to a different row, then try a second LED branch. Predict on/off before each run.",
   "allowed_changes": [
    "LED row/position",
    "supply on/off and teaching voltage",
    "LED orientation",
    "one extra LED branch with its own resistor"
   ],
   "locked_safety": [
    "resistor_220 stays in series with every LED",
    "low-voltage simulator only; no mains, no soldering"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record which row change broke or kept the circuit, and why."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "open vs closed circuit",
    "anode and cathode"
   ],
   "clarify": [
    {
     "concept": "current limiting",
     "correction": "The resistor limits current through the LED; it is not optional and each LED branch needs its own resistor."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-02",
  "no": 2,
  "title": "Two-Colour Glowing Eyes",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "40 min",
  "sim": "ready",
  "objectives": [
   "Control two LED colours independently",
   "Use a shared ground correctly",
   "Compare mixing light colours"
  ],
  "concepts": [
   "parallel branches",
   "polarity",
   "RGB colour mixing",
   "shared ground",
   "additive mixing of light",
   "independent parallel branches"
  ],
  "components": [
   "breadboard",
   "led_5mm",
   "resistor_220",
   "jumper_wires",
   "rgb-led"
  ],
  "wiring": [
   "D9 -> resistor_220 -> led_5mm A anode; cathode -> GND",
   "D10 -> resistor_220 -> led_5mm B anode; cathode -> GND",
   "Optional rgb-led: R->D9, G->D10, B->D11 via resistors; common pin -> GND (verify common-cathode type)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Channel visible when PWM >0; brighter as PWM rises"
  ],
  "expected": [
   "255/0/0: red eye",
   "0/255/0: green",
   "255+128 blue: magenta/purple teaching mix"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Two-Colour Glowing Eyes before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Predict the mixed colour before each slider change."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Can both eyes light at once?",
    "answer": "Yes, in parallel branches / separate channels."
   },
   {
    "question": "What does PWM 0 mean?",
    "answer": "Channel off."
   },
   {
    "question": "Why one resistor per LED/channel?",
    "answer": "Each branch needs its own current limit."
   }
  ],
  "teacher": "Colour is never the only label; add R/G/B text for accessibility.",
  "safety": "LED polarity/current limit; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Screen colour mixing differs from real LED wavelength, brightness and viewing angle.",
  "assetBlockers": [],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Mix your own two-eye colour: set each channel, predict the mixed colour, then run.",
   "allowed_changes": [
    "red/green/blue PWM values 0-255",
    "which eye/branch is on",
    "branch on/off independently"
   ],
   "locked_safety": [
    "own resistor per LED/channel",
    "shared ground stays connected",
    "slow changes only; no rapid flashing"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record the PWM values and the colour you predicted vs the colour shown."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "additive mixing of light",
    "independent parallel branches"
   ],
   "clarify": [
    {
     "concept": "RGB colour mixing",
     "correction": "Mixing light is additive (red+green light looks yellow); it is not mixing paints, and screen colour is illustrative only."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-04",
  "no": 4,
  "title": "Simple Torch Circuit",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "40 min",
  "sim": "ready",
  "objectives": [
   "Build a switch-controlled torch",
   "Explain open vs closed circuit",
   "Test polarity safely"
  ],
  "concepts": [
   "switch as input",
   "series circuit",
   "polarity",
   "open vs closed circuit",
   "momentary vs latching switch"
  ],
  "components": [
   "breadboard",
   "led_5mm",
   "resistor_220",
   "push_button",
   "jumper_wires"
  ],
  "wiring": [
   "5V -> push_button terminal 1",
   "push_button terminal 2 -> resistor_220 -> led_5mm anode",
   "led_5mm cathode -> GND"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "LED on only while button pressed (momentary teaching model)"
  ],
  "expected": [
   "Released: off",
   "Pressed: on",
   "Pressed+reversed LED: off"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Simple Torch Circuit before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Hold, release, then predict a latching-switch difference."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "When is the circuit complete?",
    "answer": "While the button connects the path."
   },
   {
    "question": "Is this torch latching?",
    "answer": "No, it is momentary in this model."
   },
   {
    "question": "What part limits current?",
    "answer": "resistor_220."
   }
  ],
  "teacher": "Contrast momentary button with a real torch switch verbally.",
  "safety": "low voltage; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "No beam, lens, battery drain or brightness-versus-distance model.",
  "assetBlockers": [],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Design a torch control: try momentary press vs a pretend latching (stay-on) switch and compare.",
   "allowed_changes": [
    "button press/release timing",
    "LED orientation",
    "momentary vs latching behaviour in the simulator"
   ],
   "locked_safety": [
    "resistor_220 stays in series",
    "low-voltage simulator only"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record pressed/released state against LED on/off for each switch type."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "open vs closed circuit",
    "momentary vs latching switch"
   ],
   "clarify": [
    {
     "concept": "switch as input",
     "correction": "The switch controls whether the circuit is complete; releasing a momentary button opens the circuit again."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-05",
  "no": 5,
  "title": "Buzzer / Doorbell Circuit",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "40 min",
  "sim": "ready",
  "objectives": [
   "Build a doorbell input-output circuit",
   "Explain cause and effect",
   "Use brief, classroom-safe sound"
  ],
  "concepts": [
   "digital input",
   "sound output",
   "event response",
   "active vs passive buzzer",
   "input-process-output"
  ],
  "components": [
   "breadboard",
   "buzzer",
   "push_button",
   "jumper_wires"
  ],
  "wiring": [
   "5V -> push_button -> buzzer + terminal",
   "buzzer - terminal -> GND",
   "Optional teaching variant: D2 reads button, D8 drives buzzer (verify buzzer type/current)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Buzzer sounds only while pressed; simulator volume fixed low"
  ],
  "expected": [
   "Released: silent",
   "Short press: short beep",
   "Long press: continuous tone until release"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Buzzer / Doorbell Circuit before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Predict sound duration from press duration."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "What is the input?",
    "answer": "Push button."
   },
   {
    "question": "What is the output?",
    "answer": "Buzzer sound."
   },
   {
    "question": "Why keep beeps short?",
    "answer": "Classroom comfort and hearing care."
   }
  ],
  "teacher": "Agree a class volume rule; allow visual-only mode.",
  "safety": "sound level; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Real buzzer pitch/volume and active vs passive type vary; simulator tone is illustrative.",
  "assetBlockers": [],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Invent a doorbell pattern: short and long presses as a code a partner must identify.",
   "allowed_changes": [
    "press duration and pattern",
    "pause between presses"
   ],
   "locked_safety": [
    "simulator volume stays fixed low",
    "brief sounds only; stop if sound is uncomfortable"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record the press pattern and the sound pattern it produced."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "active vs passive buzzer",
    "input-process-output"
   ],
   "clarify": [
    {
     "concept": "digital input",
     "correction": "The button is the digital input (pressed/not pressed); the buzzer is the output. Active and passive buzzers behave differently - check the type before any physical build."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-06",
  "no": 6,
  "title": "Secret Blinking-Code Light",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "45 min",
  "sim": "ready",
  "objectives": [
   "Encode a short message as timed blinks",
   "Use delays to separate symbols",
   "Decode a partner's pattern"
  ],
  "concepts": [
   "sequence",
   "timing",
   "encoding/decoding",
   "digital output",
   "symbol gaps",
   "agreed code table"
  ],
  "components": [
   "arduino_uno",
   "led_5mm",
   "resistor_220",
   "push_button"
  ],
  "wiring": [
   "D13 -> resistor_220 -> led_5mm anode; cathode -> GND",
   "Optional D2 <- push_button to GND with internal pull-up teaching model (verify)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Dash >=2.5x dot in teaching code; keep blink rate slow, no rapid strobe"
  ],
  "expected": [
   "Dot-gap-dot: two short flashes",
   "Dash: one long flash",
   "No gap: symbols merge and decoding fails"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Secret Blinking-Code Light before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Write code table first, send, partner decodes."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why are gaps part of the code?",
    "answer": "They separate symbols/letters."
   },
   {
    "question": "Dot vs dash difference?",
    "answer": "Duration."
   },
   {
    "question": "What if timing is inconsistent?",
    "answer": "Decoding becomes ambiguous."
   }
  ],
  "teacher": "Slow rate only; offer non-flashing alternative for sensitivity.",
  "safety": "flashing-light sensitivity: slow rate/opt-out; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Timing is exact in simulator; human button timing and LED persistence differ in reality.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Encode a 3-letter word of your choice with dots, dashes and gaps; swap with a partner to decode.",
   "allowed_changes": [
    "dot/dash sequence",
    "gap length",
    "message content (no personal information)"
   ],
   "locked_safety": [
    "slow blink rate only; no rapid strobe",
    "opt-out / look-away option stays available"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Keep the code table with the timed pattern so decoding can be checked."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "symbol gaps",
    "agreed code table"
   ],
   "clarify": [
    {
     "concept": "encoding/decoding",
     "correction": "A code only works if sender and receiver agree the table and timing first; this teaching code is not automatically Morse code."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-14",
  "no": 14,
  "title": "Photo-Sensitive Light",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "45 min",
  "sim": "ready",
  "objectives": [
   "Read changing light with an LDR",
   "Set a light threshold",
   "Explain sensor values are relative"
  ],
  "concepts": [
   "analog input",
   "voltage divider",
   "threshold",
   "calibration",
   "ADC counts are relative",
   "hysteresis prevents flicker"
  ],
  "components": [
   "ldr",
   "led_5mm",
   "resistor_220",
   "arduino_uno"
  ],
  "wiring": [
   "ldr one leg -> 5V; other leg -> A0 and resistor_220 (teaching divider; verify value) -> GND",
   "D9 -> resistor_220 -> led_5mm anode; cathode -> GND"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Teaching rule: LED on when ADC <400, off when ADC >450 (hysteresis band)"
  ],
  "expected": [
   "Bright ADC800: LED off",
   "Dark ADC200: LED on",
   "ADC420: previous state held"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Photo-Sensitive Light before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Cover/uncover slowly and record ADC at switching point."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "What does LDR resistance do in darkness?",
    "answer": "It generally increases."
   },
   {
    "question": "Why calibrate threshold in the room?",
    "answer": "Light levels and parts vary."
   },
   {
    "question": "Why two thresholds?",
    "answer": "To prevent flicker near one boundary."
   }
  ],
  "teacher": "Record bright/dark values before choosing threshold.",
  "safety": "low voltage; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "ADC % is not lux; LDR response is nonlinear and spectrum/temperature dependent.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Tune the light threshold for a pretend room: find where the lamp just switches, then set your own on/off points.",
   "allowed_changes": [
    "simulated light level / ADC value",
    "on and off thresholds",
    "hysteresis gap size"
   ],
   "locked_safety": [
    "ADC values stay labelled relative, not lux",
    "low-voltage simulator only"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record the exact ADC switching points in both directions (brightening and darkening)."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "ADC counts are relative",
    "hysteresis prevents flicker"
   ],
   "clarify": [
    {
     "concept": "voltage divider",
     "correction": "An LDR's resistance falls as light rises; whether ADC rises or falls with light depends on how the divider is wired."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-15",
  "no": 15,
  "title": "Introduction to Sensors",
  "band": "Explore Std 3-5 (+Std6 bridge)",
  "classes": "3-6",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Classify sensors by what they detect",
   "Compare digital and analog signals",
   "Match sensor to a suitable output"
  ],
  "concepts": [
   "sensors",
   "analog vs digital",
   "input-process-output",
   "units",
   "transducer",
   "digital = two states, analog = a range"
  ],
  "components": [
   "ldr",
   "hc_sr04",
   "push_button",
   "arduino_uno",
   "led_5mm",
   "buzzer",
   "ir-sensor"
  ],
  "wiring": [
   "ldr divider -> A0 (as #14)",
   "hc_sr04 VCC->5V GND->GND Trig->D9 Echo->D10",
   "ir-sensor OUT->D2; push_button->D3; led_5mm D13 via resistor; buzzer D8 (verify each module pinout)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Each station uses its labelled threshold; only one output active at a time in guided mode"
  ],
  "expected": [
   "Dark: LED station responds",
   "Distance <20cm: buzzer warning",
   "IR yes: indicator on",
   "Button press: event logged"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Introduction to Sensors before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Rotate stations: predict signal type before testing."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Name one analog and one digital input here.",
    "answer": "LDR analog; button/IR digital (module dependent)."
   },
   {
    "question": "What does a sensor do?",
    "answer": "Converts a physical change into a signal."
   },
   {
    "question": "Why state units?",
    "answer": "Numbers without units are ambiguous."
   }
  ],
  "teacher": "Four mini-stations prevent wiring overload; label every wire.",
  "safety": "low voltage; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Modules differ in pin order, logic level and range; simulator values are teaching approximations.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict",
   "HC-SR04 author unconfirmed conditional"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 8,
   "prompt": "Build a sensor station: choose one sensor and one output and justify the match; then swap the output.",
   "allowed_changes": [
    "which sensor station is active",
    "sensor input value",
    "matched output (LED/buzzer/indicator)"
   ],
   "locked_safety": [
    "one output active at a time in guided mode",
    "no camera/recording; no personal data"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Classify each station as digital, analog or timing-based with one reason."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "transducer",
    "digital = two states, analog = a range"
   ],
   "clarify": [
    {
     "concept": "analog vs digital",
     "correction": "Not every sensor is analog: a button/IR module may give two states, an LDR gives a range, and HC-SR04 gives echo timing that is converted to distance."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-16",
  "no": 16,
  "title": "Soil Moisture Sensor",
  "band": "Build Std 6-8",
  "classes": "6-7",
  "duration": "50 min",
  "sim": "partial-new-behaviour",
  "objectives": [
   "Measure relative soil moisture",
   "Calibrate dry/wet reference points",
   "Trigger an alert below a threshold"
  ],
  "concepts": [
   "analog sensing",
   "calibration",
   "relative percentage",
   "threshold alert",
   "relative calibration",
   "sensor drift and corrosion"
  ],
  "components": [
   "arduino_uno",
   "led_5mm",
   "buzzer",
   "oled-display",
   "soil_moisture_sensor"
  ],
  "wiring": [
   "soil_moisture_sensor (procedural_virtual) VCC->5V GND->GND AO->A0 (verify module)",
   "D9->resistor_220->led_5mm; D8->buzzer; oled-display SDA->A4 SCL->A5 (verify board I2C pins)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Dry alert when moisture <30%; clear when >=35% (hysteresis)"
  ],
  "expected": [
   "20%: LED+buzzer alert, OLED DRY",
   "50%: no alert, OLED OK",
   "32% after dry: alert held until 35%"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Soil Moisture Sensor before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Test dry, damp, wet teaching samples in that order."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Is 40% an absolute water content?",
    "answer": "No, it is relative to calibration points."
   },
   {
    "question": "Why calibrate in the actual soil?",
    "answer": "Soil type and probe contact change readings."
   },
   {
    "question": "Why hysteresis?",
    "answer": "Avoid rapid alert toggling."
   }
  ],
  "teacher": "No mains pump in this lesson; discuss corrosion and probe care.",
  "safety": "corrosion/calibration; no mains pump; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Resistive probes corrode and readings drift with soil, salinity, depth and contact.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Calibrate for a pretend plant: set dry/wet reference points, then choose your own alert level.",
   "allowed_changes": [
    "simulated moisture value",
    "dry/wet calibration points",
    "alert threshold and clear level"
   ],
   "locked_safety": [
    "percentage stays labelled relative/teaching scale",
    "no mains pump; simulator/model only"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record dry/wet reference values and the alert/clear points you chose."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "relative calibration",
    "sensor drift and corrosion"
   ],
   "clarify": [
    {
     "concept": "relative percentage",
     "correction": "The % is mapped from dry/wet reference points for this soil and probe; it is not an absolute measure of water in soil."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-18",
  "no": 18,
  "title": "Smart Dustbin",
  "band": "Build Std 6-8",
  "classes": "6-7",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Use distance to detect a hand",
   "Move a servo lid to set angles",
   "Add a close-delay before closing"
  ],
  "concepts": [
   "ultrasonic ranging",
   "servo angle",
   "state machine",
   "timing",
   "echo timing",
   "states: closed / opening / open / closing"
  ],
  "components": [
   "arduino_uno",
   "hc_sr04",
   "servo_sg90",
   "led_5mm"
  ],
  "wiring": [
   "hc_sr04 VCC->5V GND->GND Trig->D9 Echo->D10",
   "servo_sg90 signal->D6, power/GND per verified supply (do not overload board)",
   "led_5mm D13 via resistor_220"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Open to 90deg when distance <20cm; close after distance >25cm for 2s"
  ],
  "expected": [
   "60cm: lid closed 0deg",
   "15cm: lid opens 90deg",
   "Hand removed 2s: lid closes"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Smart Dustbin before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Approach slowly, hold, withdraw; predict delay."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "What triggers opening?",
    "answer": "Measured distance below threshold."
   },
   {
    "question": "Why delay closing?",
    "answer": "Give time to drop waste and avoid pinch/slam."
   },
   {
    "question": "Servo angle unit?",
    "answer": "Degrees."
   }
  ],
  "teacher": "Model only; hygiene discussion, no real waste handling needed.",
  "safety": "pinch point, hygiene; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "HC-SR04 beam can miss soft/angled objects; servo torque/load not modelled.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict",
   "HC-SR04 author unconfirmed conditional"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Tune the dustbin: change trigger distance and close-delay, then test a slow and a fast hand approach.",
   "allowed_changes": [
    "trigger distance",
    "close-delay time",
    "lid open angle in the simulator"
   ],
   "locked_safety": [
    "servo moves slowly; keep fingers clear in any physical model",
    "hygiene: model only, no real waste"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record distance, lid state and delay for each trial."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "echo timing",
    "states: closed / opening / open / closing"
   ],
   "clarify": [
    {
     "concept": "servo angle",
     "correction": "The angle is commanded, not guaranteed: load, power and linkage change real movement."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-22",
  "no": 22,
  "title": "Ultrasonic Height-Measurement System",
  "band": "Build Std 6-8",
  "classes": "6-7",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Measure vertical distance ultrasonically",
   "Convert sensor-to-head distance to height",
   "Discuss repeatability and error"
  ],
  "concepts": [
   "distance = speed x time /2",
   "subtraction model",
   "measurement error",
   "averaging",
   "repeat readings and median",
   "reference point (mount height)"
  ],
  "components": [
   "arduino_uno",
   "hc_sr04",
   "buzzer",
   "oled-display"
  ],
  "wiring": [
   "hc_sr04 Trig->D9 Echo->D10 VCC->5V GND->GND",
   "oled-display SDA->A4 SCL->A5; buzzer D8; led via D13 if used (verify)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "height_cm = mount_height - sensor_to_head; valid only if result 50-220cm teaching range"
  ],
  "expected": [
   "200-45: height 155cm displayed",
   "Reading jumps >10cm: prompt re-measure",
   "No echo: NO READING, no invented height"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Ultrasonic Height-Measurement System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Measure a box of known height first, then a volunteer only with consent / or object."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why subtract?",
    "answer": "Sensor measures gap from mount to top, not height itself."
   },
   {
    "question": "Why repeat readings?",
    "answer": "Reduce effect of one outlier."
   },
   {
    "question": "Is this a medical measurement?",
    "answer": "No, teaching model only."
   }
  ],
  "teacher": "Use objects to avoid body-measurement discomfort; aggregate/no personal data.",
  "safety": "accuracy limits, no medical claim; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Hair, posture, angle, temperature and echo quality affect real readings; no medical claim.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict",
   "HC-SR04 author unconfirmed conditional"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Test repeatability: take five readings of the same pretend height and decide which value to report.",
   "allowed_changes": [
    "mount height",
    "sensor-to-head distance",
    "number of repeat readings"
   ],
   "locked_safety": [
    "no medical or official height claim",
    "no-echo stays NO READING; never invent a height"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Show all repeat readings, not only the final height, and state the spread."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "repeat readings and median",
    "reference point (mount height)"
   ],
   "clarify": [
    {
     "concept": "distance = speed x time /2",
     "correction": "Divide by 2 because the echo time is the round trip to the target and back."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-24",
  "no": 24,
  "title": "Automatic Street-Light System",
  "band": "Build Std 6-8",
  "classes": "6-7",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Model dusk-to-dawn street lighting",
   "Apply hysteresis to avoid flicker",
   "Explain energy saving by need-based light"
  ],
  "concepts": [
   "LDR divider",
   "threshold+hysteresis",
   "energy use",
   "model vs mains system",
   "need-based energy use",
   "calibration to place and season"
  ],
  "components": [
   "arduino_uno",
   "ldr",
   "led_5mm",
   "resistor_220"
  ],
  "wiring": [
   "ldr divider -> A0",
   "D9 -> resistor_220 -> led_5mm anode; cathode -> GND (low-voltage model lamp only)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Lamp on ADC<350; off ADC>450; hold state between"
  ],
  "expected": [
   "Day ADC750: off",
   "Dusk ADC300: on",
   "ADC400: previous state held"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Automatic Street-Light System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Sweep light down then up; note different switch points."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why not one threshold?",
    "answer": "Flicker at boundary."
   },
   {
    "question": "Is the LED a real street lamp?",
    "answer": "No, low-voltage model."
   },
   {
    "question": "When should lamp be off?",
    "answer": "When ambient light is sufficient."
   }
  ],
  "teacher": "Explicitly forbid mains lamp wiring; model only.",
  "safety": "model low-voltage, no mains lamp; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "No lux, weather, lamp efficacy, shadows or mains behaviour modelled.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Design dusk settings for a pretend street: choose on/off ADC points and count how often the lamp switches in changing light.",
   "allowed_changes": [
    "simulated light level / ADC value",
    "on and off thresholds",
    "hysteresis gap size"
   ],
   "locked_safety": [
    "low-voltage model only; no mains lamp",
    "ADC stays relative, not lux"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record switching count with and without a hysteresis gap."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "need-based energy use",
    "calibration to place and season"
   ],
   "clarify": [
    {
     "concept": "threshold+hysteresis",
     "correction": "Separate on/off points stop flicker near dusk; the right values depend on the place and must be calibrated, not copied."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-26",
  "no": 26,
  "title": "Obstacle-Detection and Alert System",
  "band": "Build Std 6-8",
  "classes": "6-7",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Detect nearby obstacles by distance",
   "Grade alerts by distance bands",
   "State limits of a single sensor"
  ],
  "concepts": [
   "ultrasonic ranging",
   "distance bands",
   "alert design",
   "sensor field of view",
   "false negative (missed detection)",
   "unknown is not safe"
  ],
  "components": [
   "arduino_uno",
   "hc_sr04",
   "buzzer",
   "led_5mm"
  ],
  "wiring": [
   "hc_sr04 Trig->D9 Echo->D10 VCC->5V GND->GND",
   "led_5mm D13 via resistor_220; buzzer D8"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Clear >80cm; caution 30-80cm LED; danger <30cm LED+buzzer pulses"
  ],
  "expected": [
   "120cm: clear",
   "50cm: caution LED",
   "20cm: danger alert",
   "No echo: UNKNOWN, not 'safe'"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Obstacle-Detection and Alert System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Move target through bands and predict alert each time."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "What does no echo mean?",
    "answer": "Unknown/out of range, not guaranteed clear."
   },
   {
    "question": "Why bands instead of on/off?",
    "answer": "Earlier warning and urgency grading."
   },
   {
    "question": "One blind spot?",
    "answer": "Outside beam angle / soft angled surfaces."
   }
  ],
  "teacher": "Not a mobility or safety device; classroom model only.",
  "safety": "not a mobility/safety device claim; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Beam width, surface material, angle and temperature limit real detection.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict",
   "HC-SR04 author unconfirmed conditional"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Map the alert bands: walk a pretend obstacle closer and redesign the caution/danger distances for a corridor vs a desk.",
   "allowed_changes": [
    "obstacle distance",
    "caution and danger band edges",
    "LED/buzzer alert pattern"
   ],
   "locked_safety": [
    "no-echo stays UNKNOWN, never 'safe'",
    "model only; not a mobility or safety device"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Include the no-echo case and label it UNKNOWN in the record."
   ],
   "measured_optional": false,
   "measured_rule": "Simulated only for this lesson; do not present simulator output as a measured or real-world result.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "false negative (missed detection)",
    "unknown is not safe"
   ],
   "clarify": [
    {
     "concept": "sensor field of view",
     "correction": "One sensor sees a cone in front of it, not all around; soft or angled surfaces can be missed."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-30",
  "no": 30,
  "title": "Digital Temperature-Monitoring System",
  "band": "Build Std 6-8",
  "classes": "6-7",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Read and display temperature",
   "Set high/low alert bands",
   "Distinguish resolution from accuracy"
  ],
  "concepts": [
   "temperature sensing",
   "display",
   "alert bands",
   "accuracy vs resolution",
   "response time",
   "sampling"
  ],
  "components": [
   "arduino_uno",
   "led_5mm",
   "buzzer",
   "temp-sensor",
   "oled-display"
  ],
  "wiring": [
   "temp-sensor data->D2 (verify module type/protocol), VCC/GND per module",
   "oled-display SDA->A4 SCL->A5; led D13 via resistor; buzzer D8"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Normal <32C; caution 32-34.9C LED; alert >=35C LED+buzzer (teaching bands)"
  ],
  "expected": [
   "28C: OLED 28C normal",
   "33C: caution",
   "36C: alert",
   "Sensor disconnected: ERROR, no value invented"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Digital Temperature-Monitoring System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Step temperature slowly across bands."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Resolution vs accuracy?",
    "answer": "Smallest displayed step vs closeness to true value."
   },
   {
    "question": "Why show units?",
    "answer": "28 without degC is ambiguous."
   },
   {
    "question": "Medical use?",
    "answer": "No."
   }
  ],
  "teacher": "Compare with a classroom thermometer if available; no body measurement claim.",
  "safety": "sensor accuracy, no medical use; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Simulator is exact; real sensors have tolerance, self-heating, placement and response-time effects.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Set alert bands for a pretend room, then test how a slow sensor response changes what the display shows.",
   "allowed_changes": [
    "simulated temperature",
    "caution/alert band edges",
    "display update rate"
   ],
   "locked_safety": [
    "teaching bands only; no medical or safety claim",
    "disconnected sensor stays ERROR, no invented value"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record displayed value, band and alert state at each test temperature."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "response time",
    "sampling"
   ],
   "clarify": [
    {
     "concept": "accuracy vs resolution",
     "correction": "Resolution is the smallest step shown; accuracy is how close the reading is to the true temperature. A display can show 0.1 steps and still be inaccurate."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-32",
  "no": 32,
  "title": "Emergency Alarm System",
  "band": "Build/Engineer Std 8-9",
  "classes": "8-9",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Design a deliberate alarm trigger",
   "Latch alarm until reset",
   "Write a calm response procedure"
  ],
  "concepts": [
   "latching state",
   "debounce idea",
   "human factors",
   "model vs real alarm",
   "false alarm",
   "fail-safe thinking"
  ],
  "components": [
   "arduino_uno",
   "push_button",
   "buzzer",
   "led_5mm",
   "oled-display"
  ],
  "wiring": [
   "push_button trigger D2 to GND (pull-up teaching model); reset button D3",
   "buzzer D8; led_5mm D13 via resistor_220; oled-display SDA->A4 SCL->A5"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Trigger latches ALARM; only reset clears; visual-only mode silences buzzer"
  ],
  "expected": [
   "Idle: READY",
   "Trigger: ALARM latched + OLED",
   "Trigger released: alarm stays",
   "Reset: READY"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Emergency Alarm System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Test latch, then reset; rehearse calm procedure."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why latch?",
    "answer": "Alert persists after brief press."
   },
   {
    "question": "Who resets and when?",
    "answer": "Teacher/designated person after checking."
   },
   {
    "question": "Is this a real emergency alarm?",
    "answer": "No, model only; follow school procedure."
   }
  ],
  "teacher": "Agree sound level/visual-only option; never simulate a real emergency drill without school approval.",
  "safety": "sound level; model not real alarm; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "No reliability, power-backup, audibility or life-safety performance is modelled or claimed.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Design the human side: write the calm response steps and test trigger, latch and reset with a partner acting as operator.",
   "allowed_changes": [
    "trigger press pattern",
    "visual-only vs sound mode",
    "reset action"
   ],
   "locked_safety": [
    "model only; not a real or life-safety alarm",
    "sound stays brief and low; visual-only mode available"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record the full state sequence READY -> ALARM -> reset -> READY."
   ],
   "measured_optional": false,
   "measured_rule": "Simulated only for this lesson; do not present simulator output as a measured or real-world result.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "false alarm",
    "fail-safe thinking"
   ],
   "clarify": [
    {
     "concept": "latching state",
     "correction": "The alarm stays on after the trigger is released until a deliberate reset; that is a design choice, not a fault."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-33",
  "no": 33,
  "title": "Automatic Night-Light",
  "band": "Build/Engineer Std 8-9",
  "classes": "8-9",
  "duration": "45 min",
  "sim": "ready",
  "objectives": [
   "Build an automatic night-light",
   "Tune threshold to the room",
   "Compare with street-light hysteresis"
  ],
  "concepts": [
   "LDR",
   "threshold",
   "hysteresis",
   "low-voltage model",
   "context changes the right threshold",
   "hysteresis prevents flicker"
  ],
  "components": [
   "arduino_uno",
   "ldr",
   "led_5mm",
   "resistor_220"
  ],
  "wiring": [
   "ldr divider -> A0",
   "D9 -> resistor_220 -> led_5mm anode; cathode -> GND"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "On ADC<400; off ADC>500; hold between"
  ],
  "expected": [
   "Bright 800: off",
   "Dark 250: on",
   "450: previous state held"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Automatic Night-Light before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Dim gradually; find on/off points separately."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why calibrate at night-light location?",
    "answer": "Local shadows/light differ."
   },
   {
    "question": "What prevents flicker?",
    "answer": "Hysteresis gap."
   },
   {
    "question": "Mains night-light?",
    "answer": "No, low-voltage model."
   }
  ],
  "teacher": "Extension: compare thresholds with #24 and justify difference.",
  "safety": "low-voltage model; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Relative ADC only; no lux, eye adaptation or mains lamp behaviour.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Tune a night-light for two pretend rooms (bright corridor, dark bedroom) and compare the thresholds you needed.",
   "allowed_changes": [
    "simulated light level / ADC value",
    "on and off thresholds"
   ],
   "locked_safety": [
    "low-voltage model only; no mains lamp",
    "ADC stays relative, not lux"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Compare the two rooms' thresholds and explain the difference."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "context changes the right threshold",
    "hysteresis prevents flicker"
   ],
   "clarify": [
    {
     "concept": "threshold",
     "correction": "Same LDR principle as the street-light lesson; the context changes the values, so thresholds are tuned, not memorised."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-34",
  "no": 34,
  "title": "Motion-Detection Sensor System",
  "band": "Build/Engineer Std 8-9",
  "classes": "8-9",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Detect motion events with PIR",
   "Use a hold time after detection",
   "Discuss privacy by design"
  ],
  "concepts": [
   "PIR sensing",
   "digital event",
   "hold timer",
   "privacy",
   "PIR detects infrared change",
   "event vs continuous sensing"
  ],
  "components": [
   "arduino_uno",
   "led_5mm",
   "buzzer",
   "pir-sensor"
  ],
  "wiring": [
   "pir-sensor OUT->D2 VCC->5V GND->GND (verify module voltage/pins)",
   "led_5mm D13 via resistor_220; buzzer D8 optional"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Motion -> LED on for hold_time; retrigger extends; buzzer only if enabled"
  ],
  "expected": [
   "No motion: off",
   "Motion: on 5s",
   "Motion again at 4s: timer restarts",
   "Still person: may turn off (PIR sees change)"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Motion-Detection Sensor System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Walk, freeze, walk; predict PIR behaviour."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Does PIR identify who moved?",
    "answer": "No."
   },
   {
    "question": "Why might a still person not trigger?",
    "answer": "PIR responds to changing infrared pattern."
   },
   {
    "question": "Camera/recording?",
    "answer": "None in this lesson."
   }
  ],
  "teacher": "No camera/recording; position model away from private spaces.",
  "safety": "privacy: no camera/recording; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Heat sources, sunlight, pets, range and lens zones affect real PIR; identity not detected.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Test the hold timer: trigger motion, stay still, then move again and redesign the hold time for a corridor.",
   "allowed_changes": [
    "motion events",
    "hold time",
    "buzzer enabled/disabled"
   ],
   "locked_safety": [
    "no camera, recording or identity detection",
    "privacy by design stays in the design"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record trigger times and when the output turned off."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "PIR detects infrared change",
    "event vs continuous sensing"
   ],
   "clarify": [
    {
     "concept": "PIR sensing",
     "correction": "A PIR sensor responds to changing infrared patterns; it does not see a person, take an image, or reliably detect someone sitting still."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-35",
  "no": 35,
  "title": "Visitor Counter",
  "band": "Build/Engineer Std 8-9",
  "classes": "8-9",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Count passing events with IR beam",
   "Prevent double-counting one pass",
   "Present aggregate count only"
  ],
  "concepts": [
   "edge detection",
   "debounce/lockout",
   "counting",
   "data minimisation",
   "one beam cannot tell direction",
   "events are not people"
  ],
  "components": [
   "arduino_uno",
   "buzzer",
   "ir-sensor",
   "oled-display"
  ],
  "wiring": [
   "ir-sensor OUT->D2 VCC/GND per module (verify active level)",
   "oled-display SDA->A4 SCL->A5; buzzer D8 short tick optional"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Count once on clear->blocked edge; ignore new edges during 800ms lockout; reset only by teacher control"
  ],
  "expected": [
   "One pass: count +1",
   "Beam held blocked: still +1",
   "Two passes after lockout: +2 total",
   "Simultaneous opposite passes: may count 1 (limit)"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Visitor Counter before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Pass hand once, hold, then pass twice."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why count edges not blocked time?",
    "answer": "One long block is one pass."
   },
   {
    "question": "What is lockout for?",
    "answer": "Prevent double counts from bounce/slow pass."
   },
   {
    "question": "What personal data is stored?",
    "answer": "None; aggregate count only."
   }
  ],
  "teacher": "Do not use to track individuals; classroom doorway model only.",
  "safety": "count accuracy, privacy aggregate only; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Direction, tailgating, height and ambient IR cause real miscounts.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Try to break the counter: hold the beam, pass twice quickly, and pass from both sides; then improve the lockout time.",
   "allowed_changes": [
    "pass timing and speed",
    "lockout time",
    "reset (teacher control)"
   ],
   "locked_safety": [
    "aggregate count only; no identity, image or personal data",
    "reset stays teacher-controlled"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record passes attempted vs count shown, including the failure case."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "one beam cannot tell direction",
    "events are not people"
   ],
   "clarify": [
    {
     "concept": "edge detection",
     "correction": "Count the change from clear to blocked once; a held beam is one event, and direction needs a second beam."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-40",
  "no": 40,
  "title": "Digital Distance-Measurement System",
  "band": "Build/Engineer Std 8-9",
  "classes": "8-9",
  "duration": "50 min",
  "sim": "ready",
  "objectives": [
   "Measure distance and display with units",
   "Calibrate against known distances",
   "Report range/uncertainty honestly"
  ],
  "concepts": [
   "ultrasonic echo timing",
   "calibration",
   "mean/range",
   "beam limits",
   "median of trials",
   "calibration against known distances"
  ],
  "components": [
   "arduino_uno",
   "hc_sr04",
   "oled-display"
  ],
  "wiring": [
   "hc_sr04 Trig->D9 Echo->D10 VCC->5V GND->GND",
   "oled-display SDA->A4 SCL->A5 (verify I2C pins)"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Display median of trials teaching model; flag spread >5cm as RE-MEASURE"
  ],
  "expected": [
   "100cm stable: OLED ~100cm",
   "Spread >5cm: re-measure prompt",
   "No echo: NO READING"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Digital Distance-Measurement System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Known distances 30/60/100cm, 5 trials each."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why median/repeats?",
    "answer": "Reduce outlier effect."
   },
   {
    "question": "Distance formula idea?",
    "answer": "Speed of sound x echo time /2."
   },
   {
    "question": "Why divide by 2?",
    "answer": "Sound travels there and back."
   }
  ],
  "teacher": "Flat hard target, perpendicular, clear path.",
  "safety": "accuracy/beam limits; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Temperature changes sound speed; soft/angled/small targets and beam spread limit accuracy.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict",
   "HC-SR04 author unconfirmed conditional"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 10,
   "prompt": "Calibrate like a scientist: measure pretend known distances, plot reading vs true distance, and set your re-measure rule.",
   "allowed_changes": [
    "target distance",
    "number of trials",
    "re-measure spread limit"
   ],
   "locked_safety": [
    "no-echo stays NO READING",
    "report spread/uncertainty with every result"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Show every trial, the median and the spread for each distance."
   ],
   "measured_optional": true,
   "measured_rule": "Optional teacher-supervised low-voltage physical check only, recorded in a separate [MEASURED] table; simulated values are never reported as measured.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "median of trials",
    "calibration against known distances"
   ],
   "clarify": [
    {
     "concept": "mean/range",
     "correction": "Fix: the simulator reports the median of trials (resists one wild reading); report the range/spread alongside it, not the mean alone."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-44",
  "no": 44,
  "title": "Line-Following Robot",
  "band": "Engineer Std 10",
  "classes": "10",
  "duration": "80 min",
  "sim": "partial",
  "objectives": [
   "Use two IR sensors to follow a line",
   "Map sensor states to motor actions",
   "Tune speed to avoid oscillation"
  ],
  "concepts": [
   "feedback control",
   "differential drive",
   "sensor placement",
   "PWM speed",
   "closed-loop feedback",
   "reflectance depends on surface and light"
  ],
  "components": [
   "arduino_uno",
   "ir-sensor",
   "dc-motor",
   "motor_driver",
   "wheels_chassis"
  ],
  "wiring": [
   "ir-sensor L OUT->D2, R OUT->D3 (verify active level)",
   "motor_driver (procedural_virtual) IN1->D5 IN2->D6 IN3->D9 IN4->D10 ENA/ENB PWM teaching pins; dc-motor x2 to driver outputs; wheels_chassis (procedural_virtual) scene",
   "Common GND; motor supply separate/verified, never power motors from logic pin"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Both line: forward; left only: turn left; right only: turn right; neither/invalid: STOP both motors, fault, never search blind"
  ],
  "expected": [
   "L+R line: forward",
   "L line only: left correction",
   "R line only: right correction",
   "Neither: stop (no blind driving)"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Line-Following Robot before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Hand-move chassis over line before powered run; test each state."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why two sensors?",
    "answer": "Left/right error direction is known."
   },
   {
    "question": "Why motor_driver?",
    "answer": "Motors need more current/direction control than logic pins."
   },
   {
    "question": "Too fast effect?",
    "answer": "Overshoot/oscillation and lost line."
   }
  ],
  "teacher": "Clear floor arena, low speed first, battery/motor current check by teacher.",
  "safety": "battery/motor current, floor area; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Friction, wheel slip, line contrast, lighting, battery sag and motor mismatch not fully modelled.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 12,
   "prompt": "Tune the robot: change speed and sensor spacing on a pretend track with a gentle curve and a sharp curve.",
   "allowed_changes": [
    "motor PWM speed",
    "sensor spacing/placement",
    "track curve in the simulator"
   ],
   "locked_safety": [
    "neither sensor on line = STOP both motors; never search blind",
    "low-voltage model; clear floor area for any physical version"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record speed, curve type and whether the robot stayed on, oscillated or stopped."
   ],
   "measured_optional": false,
   "measured_rule": "Simulated only for this lesson; do not present simulator output as a measured or real-world result.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "closed-loop feedback",
    "reflectance depends on surface and light"
   ],
   "clarify": [
    {
     "concept": "feedback control",
     "correction": "Sensors measure, the controller decides, motors act, then sensors measure again - that loop is what keeps the robot on the line."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-48",
  "no": 48,
  "title": "Arduino-Based Automatic Plant-Watering System",
  "band": "Engineer Std 10",
  "classes": "10",
  "duration": "80 min",
  "sim": "partial",
  "objectives": [
   "Combine moisture sensing with pump control",
   "Use dry/wet hysteresis and max run time",
   "Design overflow/fail-safe stops"
  ],
  "concepts": [
   "closed-loop control",
   "relay/driver switching",
   "hysteresis",
   "fail-safe timing",
   "driver/relay switching"
  ],
  "components": [
   "arduino_uno",
   "relay-module",
   "soil_moisture_sensor",
   "water_pump"
  ],
  "wiring": [
   "soil_moisture_sensor (procedural_virtual) AO->A0 VCC/GND per module",
   "relay-module IN->D7 (teaching) controlling water_pump (procedural_virtual) via verified driver/supply; common ground rules verified",
   "led_5mm status D13 via resistor if fitted"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Start pump <30%; stop >=55% OR after 10s max + 60s cooldown, whichever first; sensor/tank error = pump off"
  ],
  "expected": [
   "22%: pump on",
   "55%: pump off",
   "Stuck at 25%: pump forced off by 10s max-run + fault, still off at 20s (60s cooldown)",
   "Sensor error: pump off"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in Arduino-Based Automatic Plant-Watering System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Simulate dry->watering->wet; then stuck-sensor fault."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why max run time?",
    "answer": "Overflow/flood protection if sensor fails."
   },
   {
    "question": "Why relay/driver?",
    "answer": "Pump current/voltage exceeds logic pin capability."
   },
   {
    "question": "Sensor error safe state?",
    "answer": "Pump off."
   }
  ],
  "teacher": "Water and electronics separated; teacher checks pump supply/driver; no mains pump.",
  "safety": "water separation, pump driver, overflow; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "Soil calibration, probe corrosion, pump flow/head, drainage and evaporation vary; % is relative.",
  "assetBlockers": [
   "Arduino GLB not local/decimate/attribution conflict"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 12,
   "prompt": "Stress-test the fail-safes: stuck sensor, empty tank and already-wet soil - prove the pump always stops.",
   "allowed_changes": [
    "simulated moisture value",
    "dry start / wet stop points",
    "max run time and cooldown"
   ],
   "locked_safety": [
    "max run + cooldown cannot be disabled",
    "sensor/tank error = pump off",
    "water kept away from electronics; pump driven via driver/relay, never directly from a pin"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record each fault case and the exact stop condition that ended watering."
   ],
   "measured_optional": false,
   "measured_rule": "Simulated only for this lesson; do not present simulator output as a measured or real-world result.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "fail-safe timing",
    "driver/relay switching"
   ],
   "clarify": [
    {
     "concept": "closed-loop control",
     "correction": "Sense, decide, water, sense again - with hysteresis plus a hard max-run stop so a faulty sensor cannot flood the plant."
    }
   ],
   "remove": []
  }
 },
 {
  "id": "KV-C71-P0-63",
  "no": 63,
  "title": "IoT-Based Smart Parking and Vehicle-Access System",
  "band": "Engineer Std 11-12",
  "classes": "11-12",
  "duration": "90 min",
  "sim": "partial",
  "objectives": [
   "Model slot occupancy and gate access",
   "Combine sensing, display and servo gate",
   "Design privacy/security-conscious IoT behaviour"
  ],
  "concepts": [
   "IoT state model",
   "occupancy logic",
   "access control model",
   "data minimisation/security",
   "unknown is not free",
   "authentication vs authorisation (intro)"
  ],
  "components": [
   "hc_sr04",
   "servo_sg90",
   "led_5mm",
   "oled-display",
   "esp32"
  ],
  "wiring": [
   "esp32_virtual (procedural_virtual) as controller scene; hc_sr04 Trig/Echo to teaching GPIO 5/18 (verify board pinout before any real build)",
   "servo_sg90 gate signal teaching GPIO13; led_5mm via resistor GPIO17 (never GPIO12 strapping pin); oled-display I2C teaching SDA21/SCL22 (verify)",
   "No real network, accounts, credentials or vehicle data in simulator"
  ],
  "wiringNote": "Teaching pin map only — verify exact module/board pinout, voltage, active level and current limits with teacher/datasheet before any physical build. Disconnect power before rewiring.",
  "thresholds": [
   "Occupied if distance <40cm stable 2s; gate opens 90deg only for valid_teaching_token AND slot free; invalid = stay closed + log event count only",
   "No-echo/invalid slot = UNKNOWN, never FREE; gate closed/inhibited; vehicle + valid token + known free slot all required"
  ],
  "expected": [
   "180cm+valid: gate opens, slot FREE->RESERVED teaching state",
   "25cm: OCCUPIED, gate stays closed for new entry",
   "Invalid token: gate closed",
   "Sensor no-echo: UNKNOWN, gate closed (fail-safe)"
  ],
  "steps": {
   "predict": [
    "Predict the output for each expected-output case in IoT-Based Smart Parking and Vehicle-Access System before running it.",
    "State the threshold/rule you expect to cause the change."
   ],
   "build": [
    "Place only the listed components in the simulator.",
    "Connect exactly as in the teaching pin map; check polarity, ground and resistor/driver where listed.",
    "Test free/occupied/invalid/unknown in order; audit event log contains no personal data."
   ],
   "test": [
    "Run each simulator case and compare with expected outputs.",
    "Change one input at a time across the threshold and record the switching point.",
    "Introduce the listed fault/edge case and explain the safe/unknown state."
   ]
  },
  "assessment": [
   {
    "question": "Why fail-safe closed on unknown?",
    "answer": "Avoid unsafe/unverified access."
   },
   {
    "question": "What data should not be collected?",
    "answer": "Plates, identities, credentials, location history."
   },
   {
    "question": "Is simulator token real security?",
    "answer": "No, teaching token only."
   }
  ],
  "teacher": "Model only; no real gate, network, accounts or credentials; discuss security review before any real IoT.",
  "safety": "network security/privacy, gate pinch, model only; low-voltage simulator/model only, teacher supervision for any physical version, no mains, no student personal data/accounts.",
  "accuracy": "No radio, cloud, latency, spoofing, plate recognition or gate mechanics modelled; no security claim.",
  "assetBlockers": [
   "HC-SR04 author unconfirmed conditional"
  ],
  "free_play": {
   "enabled": true,
   "mode": "simulator_sandbox",
   "minutes": 15,
   "prompt": "Red-team the car park: invalid token, unknown slot and full car park - then redesign the rules so the gate never opens wrongly.",
   "allowed_changes": [
    "slot distance/occupancy",
    "valid vs invalid teaching token",
    "gate open/closed state"
   ],
   "locked_safety": [
    "unknown slot is never FREE; gate stays closed",
    "event counts only; no plate, image or personal data",
    "teaching token model only; no real security claim"
   ],
   "reset": "Reset returns to the guided lesson defaults; free-play changes never overwrite the guided expected outputs.",
   "teacher_note": "Predict before each run; change one thing at a time. Simulator/model only unless the teacher runs a supervised low-voltage physical version."
  },
  "evidence_mode": "simulated",
  "evidence_detail": {
   "label": "[SIMULATED]",
   "capture": [
    "Prediction written before running",
    "Simulated input values and output observed, in a table",
    "One threshold/fault/edge case and what happened",
    "Record the rule table: inputs, gate decision and slot state for every case."
   ],
   "measured_optional": false,
   "measured_rule": "Simulated only for this lesson; do not present simulator output as a measured or real-world result.",
   "never_claim": [
    "No student results, school outcomes or real-world performance are claimed by this patch.",
    "Teaching model only; values are teaching approximations."
   ]
  },
  "concept_fixes": {
   "add": [
    "unknown is not free",
    "authentication vs authorisation (intro)"
   ],
   "clarify": [
    {
     "concept": "access control model",
     "correction": "A valid token alone is not enough: vehicle present + valid token + known free slot are all required, and any unknown state fails safe (gate closed)."
    }
   ],
   "remove": []
  }
 }
];
