// The fire rules this training teaches: the United Arab Emirates.
// Classes and pairings follow Chapter 4 of the UAE Fire and Life Safety Code of Practice (2017, updated September 2018), as quoted in
// published copies. To use another country's rules, copy this file, change it, and name it in menu.json.
RULES({
  country: 'UAE', number: '997', service: 'Civil Defence',
  classes: [
    { letter: 'A', name: 'Ordinary solids', what: 'Paper, wood, cardboard, fabric and most plastics. Things that leave ash.', colour: '#2f9e58' },
    { letter: 'B', name: 'Flammable liquids and gases', what: 'Petrol, diesel, paint, solvents, and gases such as LPG.', colour: '#d93a2b' },
    { letter: 'C', name: 'Live electrical equipment', what: 'Panels, sockets, chargers and machines that still have power.', colour: '#2f7fd1' },
    { letter: 'D', name: 'Metals that burn', what: 'Magnesium, titanium, sodium, lithium and similar, mostly as dust or shavings.', colour: '#e0a100' },
    { letter: 'K', name: 'Cooking oil and fat', what: 'Deep fryers, woks and pans of hot vegetable oil or animal fat.', colour: '#2d2a4a' },
  ],
  // In the order they hang on the rack. The shapes in hall.blood expect carbon dioxide fourth.
  tools: [
    { name: 'Water', short: 'WATER', band: '#d93a2b', bandName: 'red', ink: '#ffffff', for: 'A', good: 'Soaks and cools burning solids.', never: 'Never on live electrics, burning liquids, cooking oil or metals.' },
    { name: 'Foam', short: 'FOAM', band: '#f3e3bd', bandName: 'cream', ink: '#2d2a4a', for: 'A B', good: 'Lays a blanket over burning liquid and seals in the vapour. Most foam units are also marked for solids.', never: 'Never on live electrics, cooking oil or metals. Foam is mostly water.' },
    { name: 'Dry powder', short: 'POWDER', band: '#2f6fd1', bandName: 'blue', ink: '#ffffff', for: 'A B C', good: 'Knocks flames down fast on solids, liquids and live electrics.', never: 'Not for cooking oil or metals. Indoors, the cloud makes it hard to see and breathe.' },
    { name: 'Carbon dioxide', short: 'CO\u2082', band: '#17171c', bandName: 'black', ink: '#ffffff', for: 'B C', good: 'Smothers the fire and leaves nothing behind, so it suits electrics.', never: 'Not for cooking oil or metals. The horn gets cold enough to burn skin, and the gas can suffocate you in a small room.' },
    { name: 'Wet chemical', short: 'WET CHEM', band: '#f5c518', bandName: 'yellow', ink: '#2d2a4a', for: 'K', good: 'Turns the top of the hot oil into a soapy lid and cools it, so it can\u2019t light again.', never: 'Never on live electrics, burning fuel or metals.' },
    { name: 'Special powder for metals', short: 'METAL', band: '#2f6fd1', bandName: 'blue', ink: '#ffffff', for: 'D', good: 'Buries burning metal under a crust that keeps the air out.', never: 'Only for metals. It\u2019s no use on other fires.' },
  ],
  labels: 'Look for these letters on the label, but look at the pictures too. Many extinguishers sold here carry European labels, where C means gases, F means cooking oil, and electrical fires have no letter.',
  colours: 'The coloured band is common on extinguishers here, but not every one has it. The label decides, never the colour.',
  // One entry for each burning set, in the order of hall.blood. grades and why follow the order of the tools.
  // Grades: 0 makes it worse, 1 doesn't put it out, 2 works, 3 the best choice.
  fires: [
    { cls: 'A', grades: [3, 2, 2, 1, 2, 1], why: [
      'Water soaks in and cools the paper and cardboard right through, so the fire can\u2019t start again from the embers.',
      'Foam works, because most foam units are marked for solids too. Water does the same job and leaves the foam for a liquid fire.',
      'Powder puts the flames out, but it doesn\u2019t cool the embers, so cardboard can light again. It also fills the room with dust.',
      'Carbon dioxide blows the flames away for a moment. The cardboard stays hot, and the fire comes back.',
      'It can work, because it\u2019s mostly water. But now the kitchen has none, and it\u2019s the one that kitchen needs.',
      'That powder is made to bury metal. It barely touches a cardboard fire.'] },
    { cls: 'B', grades: [0, 3, 2, 2, 0, 1], why: [
      'Fuel floats. The water sank under it and carried the burning fuel across the floor.',
      'Foam floats on the fuel and seals in the vapour, so it can\u2019t light again.',
      'Powder knocks the flames down fast, but leaves no blanket. One hot spark can light the fuel again.',
      'Carbon dioxide works on a small tray, but leaves no blanket. Once the gas drifts off, the fuel can light again.',
      'That jet is mostly water. It stirred up the burning fuel and spread it.',
      'That powder is made for metals. The fuel kept burning around it.'] },
    { cls: 'C', grades: [0, 0, 2, 3, 0, 1], why: [
      'Water conducts electricity. The current can travel back along the jet to you.',
      'Foam is mostly water, so it conducts. The current can travel back to you.',
      'Powder doesn\u2019t conduct, so it\u2019s safe and it works. But the dust gets into everything and ruins equipment that the fire missed.',
      'Carbon dioxide doesn\u2019t conduct and leaves nothing behind, so the rest of the panel survives.',
      'Wet chemical conducts electricity. The current can travel back along the jet to you.',
      'That powder is made for metals. The panel kept burning.'] },
    { cls: 'K', grades: [0, 0, 1, 0, 3, 1], why: [
      'Water sinks into the hot oil, turns to steam in an instant and throws burning oil out of the fryer. This is the mistake that burns kitchens down.',
      'Foam is mostly water. It turned to steam under the oil and threw burning oil into the air.',
      'Powder puts the flames out for a second, but the oil stays far too hot and lights itself again.',
      'The strong jet of gas can splash burning oil out of the fryer, and it doesn\u2019t cool the oil.',
      'Wet chemical makes a soapy lid on the oil and cools it, so it can\u2019t light again. It\u2019s the only type the UAE Fire Code lists for this class.',
      'That powder is made for metals. The oil kept burning.'] },
    { cls: 'D', grades: [0, 0, 1, 0, 0, 3], why: [
      'Burning magnesium tears water apart and releases hydrogen, which explodes.',
      'Foam is mostly water. Burning magnesium tears it apart and releases hydrogen.',
      'Ordinary powder isn\u2019t made for metals. The magnesium kept burning underneath.',
      'Magnesium burns in carbon dioxide. You fed it.',
      'That\u2019s mostly water. Burning magnesium tears it apart and releases hydrogen.',
      'The special powder forms a crust that keeps air out and soaks up heat. Then leave it alone, because metal stays hot inside for a long time.'] },
    { cls: 'B', leave: true, grades: [1, 1, 3, 2, 1, 1], why: Array(6).fill('Even the right extinguisher is the wrong idea here. If the flame goes out while gas still leaks, the gas fills the room and explodes.') },
  ],
  // The same six fires, told for the player's own kind of workplace.
  stories: {
    office: [
      ['Waste paper', 'The printer room. A month of flattened boxes sits next to an overfull bin, and the bin has just caught fire.'],
      ['Spilled fuel', 'The generator room. A fuel can has tipped over, and the drip tray under it is burning.'],
      ['Electrical panel', 'The server room. The distribution board is burning, and its green lights show that it still has power.'],
      ['Deep fryer', 'The staff canteen. Someone left the fryer on during a phone call, and the oil has caught fire.'],
      ['Metal shavings', 'The prototype workshop downstairs. A tray of magnesium shavings is burning with a hard white light.'],
      ['Gas cylinder', 'The terrace. The cylinder for the barbecue is leaking at the valve, and the leak is on fire.']],
    service: [
      ['Waste paper', 'The delivery area. This morning\u2019s boxes are still stacked beside an overfull bin, and the bin has just caught fire.'],
      ['Spilled fuel', 'The store behind the car park. A fuel can for the garden machines has tipped over, and the tray under it is burning.'],
      ['Electrical panel', 'The corridor behind the front desk. The distribution board is burning, and its green lights show that it still has power.'],
      ['Deep fryer', 'The kitchen, in the middle of dinner service. The fryer got too hot, and the oil has caught fire.'],
      ['Metal shavings', 'The repair shop next door. A tray of magnesium shavings is burning with a hard white light.'],
      ['Gas cylinder', 'The outdoor kitchen. A cylinder is leaking at the valve, and the leak is on fire.']],
    site: [
      ['Waste paper', 'The packing area. Flattened boxes are stacked on a pallet beside an overfull bin, and the bin has just caught fire.'],
      ['Spilled fuel', 'The refuelling point. A fuel can has tipped over, and the drip tray is burning next to two tins of thinner.'],
      ['Electrical panel', 'The plant room. The distribution board is burning, and its green lights show that it still has power.'],
      ['Deep fryer', 'The camp kitchen. The fryer got too hot while the cook was outside, and the oil has caught fire.'],
      ['Metal shavings', 'The machine shop. A tray of magnesium shavings from the lathe is burning with a hard white light.'],
      ['Gas cylinder', 'The mess tent. A cylinder is leaking at the valve, and the leak is on fire.']],
  },
  clues: [
    'Paper and cardboard. It\u2019s smaller than a waste bin, nobody else is near it, and the exit is behind you.',
    'A pool of liquid with flames across the whole surface. The spill is contained by the tray, and the exit is behind you.',
    'Look for what feeds it: wires and breakers, with the power still on. Nobody has been able to reach the main switch.',
    'Smoking oil in an open fryer. The flames are above the oil, and the hood is still clear.',
    'Bright white flames, almost no smoke, and thin curls of metal. Don\u2019t stare at a real one: it can hurt your eyes.',
    'A steady hiss, and a blue flame coming straight from the valve. The handle is inside the flame, so nobody can close it.'],
  identify: [
    'Paper, cardboard and wood leave ash behind.', 'The fuel is a liquid, so it burns across its surface and can spread.', 'The power is still on. That matters more than what the panel is made of.',
    'Cooking oil burns far hotter than fuel does, so it has a class of its own.', 'The metal itself is burning. Very few extinguishers can touch it.', 'Gas shares Class B with flammable liquids in the UAE Fire Code. But this fire has a special danger.'],
  after: [
    'Leave the ashes alone. Watch it for a while, because embers can light again.', 'Keep the foam blanket whole. If you walk through it, vapour escapes and can light again.', 'Get the power switched off before anyone touches the panel. Without power, what\u2019s left counts as Class A.',
    'Turn off the heat if you can reach it, and don\u2019t move the fryer. The oil stays hot for hours.', 'Don\u2019t touch, move or wet the heap. Metal can glow under the crust for hours.', 'If you can reach the valve without passing the flame, close it. That stops the fire at its source. If you can\u2019t, leave.'],
  // Before anyone picks up an extinguisher.
  before: ['The alarm is on, and someone has called 997.', 'Everyone else is on the way out.', 'The fire is small, no bigger than a waste bin, and it isn\u2019t spreading.', 'The room isn\u2019t full of smoke.', 'Your way out is behind you.', 'You have the right extinguisher.'],
});
