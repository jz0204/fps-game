'use strict';

// Keep mission state language-neutral. Both scripts share the speaker and
// transmission IDs in route.js, including the final reply at index 24.
let english = false;
const tr = (zh, en) => (english ? en : zh);
const dialogueText = (id) => tr(communications[id][1], englishRadio[id]);
const englishRadio = [
  "Recovery, do you copy? This is Lan, your pilot. Follow the blue-green lights. I'll guide you in.",
  "Those loaders used to move cargo. Since last night, they've gone after every boat that comes near the dock.",
  "Someone's hiding a signal in the tide reports. Tune in three times and we can pick it up.",
  "Listen. Six short tones, one long. That's an old divers' distress call. Keep the gate powered.",
  "The water's up to deck three. We need to bleed the pressure off this line before we can open the next hatch.",
  'The pumps are out of sync. Break up the crystals, then follow the beat to get the pumps back in time.',
  "I've put the power core on that cart. It runs off your induction field, so stay close.",
  'Restoring power buys them some time down there. Get ready. The current will draw more machines.',
  "We're back on the surface. Look out to sea. All the buoys are flashing in the same direction.",
  "That's a live signal. Every minute, the tapping at the end gets a little faster. Someone's still down there.",
  "The wind's turned! The far end of the bridge is flooding. Follow the white lights to the floodgate. Run!",
  'That floating crane is jamming the signal. Three layers of armor. Dodge the pulses and wait for the core to light up.',
  "Can you hear me? Lin, ecology team. Twelve in pod six, two of them kids. We're running out of air.",
  "I wired the emergency lights to the algae tanks. If you see a green glow, you're on our trail.",
  "Those crates hold every seed on the station. Get the cart through first. I'll take over the vents.",
  "I've got the crew list. There are thirteen people missing. Lin, where are you?",
  "Bottom deck. I'm holding the intake valve shut by hand. If I let go, their escape pod floods.",
  "Get this hydraulic clamp to the valve. It'll hold back the water for Lin. The cart's yours.",
  "It's locked. Hear that? That's the first time I've been able to take my hands off this thing. Thank you.",
  "All thirteen aboard. The pod's on its way up! This place is coming apart. Follow the lights and don't look back.",
  "We've surfaced, but our navigation screen is dark. We're two nautical miles from the reef.",
  "The machines have the last relay towers. I'll buy you some time. Hold that antenna.",
  "Just one beacon left. Every machine out there is heading your way. We'll be waiting for your signal.",
  "The machines have stopped. I can see the sky. There's a light to the west. Lan, can you give us a heading?",
  "I can see your lights. Next time we meet, I'll be the one to show you the sea.",

  // Second transmissions, in sector order.
  "Copy that. Next console's at the end of the breakwater. Use your pulse to locate the machines.",
  "I'm picking up the signal in the crystals too. The whole station's relaying the same sound.",
  "Confirm when the needle hits the green zone. Take your time. It'll come around again.",
  "I learned that distress call as a kid. Never thought I'd hear it for real.",
  'The pressure gauge just moved. Clear the last few crystals before another pipe bursts.',
  'Listen. The pump on the right just kicked in. Almost there.',
  "Power's steady. The cart will move again as soon as you get close.",
  "The water's going down! I just saw lights come on in a few of the lower cabins.",
  "Our ship's just beyond that wall of snow. The wind's too strong. You're the only one who can get the signal out.",
  "I've patched the receiver into your headset. Move closer to the antenna and try again.",
  'The bridge is shaking. Keep your eyes on those lights and run for it!',
  "It's charging up. As long as the escorts are there, the core stays shielded.",
  "The kids are counting the lights as you pass. One, two. We know you're on your way.",
  "The algae recycle our air. They're the only reason we've lasted this long without power.",
  'The biggest crate holds wheat. Every year, the first green shoot on the station comes up in here.',
  "Lin? Your name's missing from the list for pod six. Do you copy?",
  "Don't send anyone down here. I just need something to hold this valve shut.",
  "Hear that, Lin? We're coming for you. Nobody gets left behind.",
  "I made it to the lift. I didn't have the nerve to tell you before. I'm scared of the dark.",
  "Eyes ahead. Follow the lights! There's one last gate to get through.",
  "So that's what the wind sounds like against a porthole. I'd never heard it before.",
  "The relay's picking up our ship now. Hang on a little longer!",
  "The last machine is at the top of the tower. When you get back, coffee's on me.",
  "Look west, Lin. Any minute now, you'll see us.",
];

const sectorNames = [
  'North Breakwater',
  'Cargo Pier',
  'Dock Control',
  'Dive Lock',
  'Salt Spray Corridor',
  'Twin Turbines',
  'Service Rail',
  'Low-Pressure Main',
  'Outer Span',
  'Beacon Field',
  'Fault Line',
  'Array Rooftop',
  'Pressure Chamber',
  'Algae Tanks',
  'Observation Deck',
  'Seed Vault',
  'Echo Shaft',
  'Seabed Tunnel',
  'The Thirteenth',
  'Emergency Ascent',
  'Ice Dock',
  'Relay Station',
  'Tower Crown',
  'Homeward',
];
const sectorName = (i) => tr(route[i][0], sectorNames[i]);
const difficultyName = (i) => tr(difficulty[i].name, ['Story', 'Standard', 'Deep Dive'][i]);
const englishChapters = [
  ['64°12′ N  ·  Floating Harbor', 'Cross the loading docks and bring Lift One online.'],
  ['18 m below sea level  ·  Pump Station', 'Restart the seawater pumps.'],
  ['Eye of the storm  ·  Array Bridge', 'Trace the repeating distress call.'],
  ['86 m below sea level  ·  Habitat', 'Reach the sealed deep-sea lab.'],
  ['212 m below sea level  ·  Sonar Shaft', 'Move the escape pod onto the launch rail.'],
  ['Sunset  ·  Arc Light Tower', 'Lift the lockdown and light the beacon for the survivors.'],
];
const englishPassages = [
  null,
  ['The Halocline', 'Descending to 18 m'],
  ['Eye of the Storm', 'Returning to the surface'],
  ['Greenhouse Ring', 'Descending to 86 m'],
  ['Echo Shaft', 'Descending to 212 m'],
  ['Ascent Channel', 'Crossing the ice field'],
  ['Homeward', 'Thirteen life signs'],
];
const englishTasks = {
  l: ['Link to the console', 'Move closer and {use} to connect'],
  f: ['Break the amber crystals', 'Fire at the glowing crystals'],
  t: ['Tune the signal', 'At the console, {use} to begin'],
  g: ['Hold the beacon', 'Stay inside the ring to keep the link'],
  e: ['Escort the cart', 'Stay close to keep the cart powered'],
  b: ['Destroy the rogue unit', 'Clear the escorts, then hit the glowing core'],
  r: ['Follow the exit lights', 'Reach the ring before the flood'],
  x: ['Reach the exit', 'Go through the open hatch'],
  k: ['Clear the machines', '{pulse} to stun nearby machines'],
};
function missionBanner(game) {
  switch (game.banner) {
    case 'linked':
      return tr('连接成功　/　', 'LINKED  /  ') + pad(game.goal) + ' · ' + pad(game.map.nodes.length);
    case 'shielded':
      return tr('屏障启动　·　先清除护航机', 'Barrier up  ·  Clear the escorts');
    case 'supplies':
      return tr('应急补给　·　护盾已恢复', 'Emergency supplies  ·  Shield restored');
    case 'exposed':
      return tr('屏障解除　·　内核暴露', 'Barrier down  ·  Core exposed');
    case 'locked':
      return tr('控制台锁定　·　清除周围的失控机器', 'Console locked  ·  Clear nearby machines');
  }
}
