// The lines every scenario of this training shares: the five letters, the lessons, and the questions on the door.
TRAINING({
  id: 'smart-objectives', name: 'SMART objectives', word: 'SMART',
  letters: ['Specific', 'Measurable', 'Achievable', 'Relevant', 'Time-bound', 'Your own objective'],
  // {verb} is the scenario's vague verb.
  lessons: [
    `A stranger can now tell who is acting and what will change. "{verb}" could not do that.`,
    `You have a starting point and a number that shows the result, not the effort. Without today's figure, no target means anything.`,
    `It stretches the team, and there is evidence they can do it with what they have.`,
    `Now there's a reason to care. If you can't finish the words "so that", question the objective before you start it.`,
    `The date comes from something real, and regular checks leave time to change course.`],
  // The same idea turned towards the player's own job, by role.
  atWork: {
    exec: [
      `Pick one line from your strategy. Could two directors read it and do different things? Name the owner and the change, then read it to them again.`,
      `Ask for today's number before you approve a target. If nobody has it, getting it is the first milestone.`,
      `Ask the people who'll deliver it what would have to be true. If the answer is "a miracle" or "a reorganisation", change the target or fund it.`,
      `Say the goal aloud and finish it with "so that". If it only ends in "so that we hit the goal", drop it and free the people.`,
      `Tie the deadline to something customers or the board will notice, and book the reviews now. An objective nobody reviews is a suggestion.`],
    ops: [
      `Look at your shift board. Swap "focus on quality" for the one thing a crew should do differently, and say which crew.`,
      `Measure it for one normal week before you set a target. Use the typical day, not the best shift and not the day of the flood.`,
      `Try it on one line, one aisle or one ward first. A two-week trial beats a two-hour argument.`,
      `Tell the crew what the number protects: a contract, a patient, a weekend off. People move faster for a reason than for a chart.`,
      `Set the date by the next peak, audit or delivery, then check at the same time every week. Short and boring works.`],
    service: [
      `Take "give great service" and turn it into something a customer would notice in the first five minutes.`,
      `Count it yourself for a week. A tally on the back of an order pad is a perfectly good dashboard.`,
      `Pick something you control. You can't fix the car park, but you can say hello before the customer does.`,
      `Finish it with "so that". If it makes a customer come back or your shift calmer, it's worth asking your manager for.`,
      `Choose a date before your next busy season, and tell one colleague. They will ask. That's the point.`],
  },
  // Shown at the top of each puzzle to players who said this is new to them.
  plain: [
    `Specific means anyone can tell who will do what, and where.`,
    `Measurable means there's a number today and a number you want.`,
    `Achievable means it's hard, but there's evidence you can do it.`,
    `Relevant means it helps something bigger that people care about.`,
    `Time-bound means there's a date, and a moment to check before it.`],
  next: [
    `The monitor above the safe flickers on.`,
    `The safe swings open. Three brass weights now stand beside the scale.`,
    `The scale settles, and the bookcase behind you slides aside.`,
    `Across the room, the tall clock starts to tick.`,
    `The clock strikes five. The party has started, and the panel on the door is awake.`],
  locked: [``,
    `The monitor is dark and the keypad is dead. The box with three dials on the desk looks wired to it.`,
    `The right-hand pan is empty and there are no weights in sight. The safe might hold them.`,
    `The bookcase won't move by hand. A cable runs from it to the scale.`,
    `The clock has stopped at the wrong time. It seems to be waiting for something behind the bookcase.`,
    `The smart lock needs all five lamps before it wakes: S, M, A, R, T. It has heard "I'm basically done" before.`],
  // The five puzzles, the door, then the things worth a look. {report} and {survey} are the scenario's posters.
  spots: ['The three dials', 'The safe', 'The scale', 'The hidden wall', 'The tall clock', 'The door', 'Corkboard', 'Whiteboard', 'Wall monitor', '{report}', '{survey}', 'Calendar', 'Bookcase', 'Team photo'],
  ask: [
    `Three dials, one for each missing part of the objective. The answers are in the room.`,
    `The safe asks what to measure, then for a two-digit code.`,
    `The left pan holds what the team can manage. Balance it with the right target.`,
    `Three goals hang here. Only one explains why this objective matters.`,
    `Set the deadline, then how often to check.`,
    `The example is finished. The door wants one more: yours.`],
  dark: `The screen is dark.`,
  median: `Typical means the middle value, not the average.`,
  bookcase: `Heavy, on rails, and full of management books with unbroken spines. It won't move by hand, but a cable runs from it to the scale.`,
  codeWrong: `The lock stays shut. Sort the five figures on the monitor from smallest to largest and take the middle one. That's the typical one, and a single bad day ({worst}) can't distort it.`,
  // First hints, then second. A scenario supplies the ones marked null.
  hints: [
    [`Read the corkboard to the left of the whiteboard, and look at the photo on the desk.`, null],
    [null, `Sorted, the five figures are {sorted}. The code is the one in the middle.`],
    [`Read the {reportname} on the wall to the left of the scale.`, `The trial already reached one of these targets, with the same people and one simple change.`],
    [`Read the {surveyname} on the right-hand wall, near the clock. What costs the most?`, null],
    [`Use the calendar beside the clock. When can the work start, and what is it too late after?`, null],
    [`Answer in your own words. Short is fine, as long as someone else would understand it.`, `Answer in your own words. Short is fine, as long as someone else would understand it.`]],
  fields: [`Who will do what?`, `What number moves, from where to where?`, `What makes it possible?`, `So that...?`, `By when, and when will you check?`],
  door: `The example is done. The smart lock wants one for your own job, so your team can see you took your own advice. Use a real one. "Survive Monday" doesn't count.`,
  // A true story for each letter. Sources are listed in README.md.
  stories: [
    `George Doran introduced SMART in a management magazine in November 1981. His A stood for "assignable", meaning who does the work. Managers have been swapping the letters around ever since, possibly to avoid being assigned.`,
    `In 1999 NASA lost a 125 million dollar Mars orbiter. One team's software worked in pounds of force and the other's expected newtons. Write the unit next to your number. It's cheaper.`,
    `Strava, the fitness app, named the point in mid-January when people tend to give up their resolutions. It's called Quitter's Day. The running shoes are still in the box.`,
    `The Babylonians often get credit for the first New Year promises, about 4,000 years ago. They vowed to pay debts and return things they'd borrowed, so that the gods stayed on their side. As a "so that", it's hard to beat.`,
    `The Sydney Opera House was due to be finished in 1963 for 7 million Australian dollars. It opened in 1973 and cost 102 million. Beautiful building, terrible calendar invite.`],
  pages: [
    `Say who will do what. Nobody can "improve" on a Tuesday morning, but they can cut a waiting time.`,
    `Write today's number next to the one you want. No number, no bragging.`,
    `Aim high, then ask the people who'll do the work. First they'll laugh, then they'll tell you the truth.`,
    `Finish the sentence "so that...". If it ends with "so that we have a dashboard", start again.`,
    `Pick a date you could miss, and a day to check. "Soon" isn't on any calendar.`],
});
