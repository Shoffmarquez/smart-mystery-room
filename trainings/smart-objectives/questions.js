// The questions asked before the game starts, and what the answers change.
QUESTIONS({
  role: { ask: `What best describes your job?`, why: `This picks the kind of story you get.`, options: [
    ['exec', `I lead the business`, `Executive, director, owner`],
    ['ops', `I run operations`, `Shift lead, site manager, planner, supervisor`],
    ['service', `I serve customers`, `Front desk, floor, phone, email`]] },
  // Each answer names the scenario in cases/ that it opens.
  place: { ask: `Which is closest to where you work?`, why: `This picks the room, the clues and the objective you'll fix.`, options: {
    exec: [['growth', `Office, tech, finance or consulting`], ['hotels', `Hotels, travel or restaurants`], ['shops', `Shops or consumer brands`], ['growth', `Something else`]],
    ops: [['warehouse', `Warehouse, transport or delivery`], ['factory', `Factory or production`], ['clinic', `Clinic, hospital or care`], ['building', `Building sites or maintenance`], ['warehouse', `Something else`]],
    service: [['restaurant', `Restaurant, cafe or bar`], ['reception', `Hotel, shop or front desk`], ['support', `Phone, email or chat`], ['reception', `Something else`]] } },
  aim: { ask: `What would you most like to change at work?`, why: `At the end you write an objective of your own. This picks the example that helps you.`, options: [
    ['speed', `Less waiting`], ['quality', `Fewer mistakes`], ['people', `A happier team`], ['money', `More sales, less waste`]] },
  level: { ask: `How well do you know SMART objectives?`, why: `This sets how much help you get.`, options: [
    ['new', `They're new to me`, `You get a plain explanation and a first hint at each lock`],
    ['some', `I've heard of them`, `Hints when you ask`],
    ['sure', `I use them already`, `Your first wrong answer gets no explanation`]] },
  team: { ask: `Who is your guide for?`, why: `You finish the game with a guide for your team. Give the team's name, or leave it empty. It stays on this device.`, hint: `Night shift, Dubai office...` },
  // Examples on the door, by role and by what the player wants to change. Each must pass the door's own checks.
  examples: {
    exec: {
      speed: [`The leadership team will cut the time from proposal to decision`, `Typical decision, from 24 days to 10`, `Directors approve anything under 10,000 themselves`, `We stop losing deals while we think`, `By 30 September, checked at each monthly board meeting`],
      quality: [`The finance director will cut errors in the monthly board pack`, `Corrections per pack, from 14 to 3`, `One owner for each figure, and a check two days earlier`, `The board decides on the first reading`, `By 31 March, checked after every pack`],
      people: [`Department heads will reduce resignations in the first year`, `First-year leavers, from 30% to 18%`, `A monthly one-to-one, already working in two departments`, `We keep the people we paid to train`, `By 31 December, checked every quarter`],
      money: [`The sales director will raise repeat orders from existing clients`, `Clients ordering twice a year, from 40% to 55%`, `Account reviews tested with ten clients last quarter`, `We depend less on finding new clients`, `By 30 June, checked on the first Monday of each month`] },
    ops: {
      speed: [`The day shift will cut the time trucks wait at the loading dock`, `Typical wait, from 50 minutes to 25`, `Booked arrival slots, tested on Dock 2`, `Drivers leave on time and stop charging us for waiting`, `By 31 May, checked every Friday`],
      quality: [`The packing team will cut orders sent with the wrong item`, `Wrong items per 1,000 orders, from 12 to 4`, `A scan before sealing, tested on one bench for two weeks`, `Fewer returns come back to our own dock`, `By 30 April, checked every Monday`],
      people: [`Shift leads will cut last-minute changes to the rota`, `Changes per week, from 20 to 8`, `Rotas published 14 days ahead, as the night team already does`, `People can plan a life and stop calling in sick`, `By 1 June, checked every two weeks`],
      money: [`The maintenance crew will cut emergency repairs on Line 2`, `Emergency call-outs per month, from 11 to 5`, `A 30 minute check every Sunday, with the parts we already hold`, `We spend the overtime budget on output`, `By 30 September, checked on the first of each month`] },
    service: {
      speed: [`The front desk will cut the time guests queue at check-in`, `Typical queue, from 15 minutes to 6`, `Details collected by message the day before`, `Guests start their stay in a good mood`, `By 15 June, checked every Sunday evening`],
      quality: [`The floor team will cut dishes sent back to the kitchen`, `Dishes sent back per week, from 18 to 7`, `Reading every order back to the table`, `Guests get what they ordered and tip accordingly`, `By 1 May, checked every Monday before opening`],
      people: [`Our team will cut the number of missed breaks`, `Missed breaks per week, from 15 to 3`, `A break list agreed at the start of each shift`, `Nobody serves the last customer on an empty stomach`, `By 30 April, checked every Friday`],
      money: [`I will raise the number of customers who add a second item`, `Second items per shift, from 8 to 14`, `One honest suggestion per customer, tried for a week`, `The shop hits its monthly target without discounts`, `By 31 July, checked at the end of each week`] },
  },
});
