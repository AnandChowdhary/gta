// Story content. Every character here is fictional. Positions are metres from M Block Market.
const near = (g, re, k) => { const p = g.W.d.pois.find(p => re.test(p[1]) && (!k || p[0] === k)); return p && [p[2] / 10, p[3] / 10]; };
export const HOME = [-150, 140];
export const MISSIONS = [
  { id: 'mummy', n: 'Mummy Ka Order', at: HOME, by: 'Mummy', pay: 500, steps: g => [
    { say: [['Mummy', 'Beta, uth gaye? Guests aa rahe hain. Theobroma se brownies le aao.'], ['Mummy', 'M Block Market. Scooty le jao. Aur helmet pehen ke!']] },
    { spawn: 5, near: HOME, t: 'Get on the scooty (F)' }, { go: near(g, /^Theobroma$/) || [27, 30], t: 'Ride to Theobroma, M Block Market' },
    { say: [['Cashier', 'Four brownies. UPI ya cash?'], ['You', 'UPI. Scanner chal raha hai?'], ['Cashier', 'Nahi.']] }, { go: HOME, t: 'Take the brownies home. Gently.', soft: 4 }, { say: [['Mummy', 'Itni der? Chalo theek hai. Change kahan hai?']] }] },
  { id: 'nehru', n: 'Nehru Place Jugaad', at: [96, 78], by: 'Bunty', pay: 1200, need: 'mummy', steps: () => [
    { say: [['Bunty', 'Bhai, phone paani mein gir gaya. Nehru Place mein apna banda hai.'], ['Bunty', 'Shop 5 minute mein band ho jayegi. Gaadi bhaga!']] },
    { spawn: 0, near: [96, 78], t: 'Get in Bunty\'s hatchback (F)' }, { go: [868, -1712], t: 'Reach Nehru Place before the shop shuts', time: 330 },
    { say: [['Repair Bhaiya', 'Display gaya, battery gayi, board gaya.'], ['Repair Bhaiya', '₹1,500. Original ka duplicate laga dunga.'], ['You', 'Chalega.']] }] },
  { id: 'mis', n: 'Bell Bajne Se Pehle', at: [-60, -20], by: 'Tanya', pay: 2000, need: 'nehru', steps: g => { const m = g.W.d.lm, o = (k, x, z) => [m[k][0] + x, m[k][1] + z]; return [
    { say: [['Tanya', 'Alumni day at Mother\'s International! Everyone\'s already there.'], ['Tanya', 'Outer Ring Road, then left on Aurobindo Marg. Hurry!']] }, { go: 'mis', t: 'Drive to The Mother\'s International School', time: 540 },
    { say: [['Guard Bhaiya', 'Arre, aap! Kitne bade ho gaye. Andar jao.']] }, { collect: [o('Senior Building', -40, 12), o('Front field', 0, 0), o('Back field', 10, 4), o('Track field', 0, 0), o('Hall of Aspiration', 30, 0)], names: ['The pond by the Senior Building', 'Front field basketball court', 'Back field', 'The track', 'Hall of Aspiration'], t: 'Find five school memories on foot' }, { say: [['Tanya', 'Kuch nahi badla. Samosa bhi wahi size ka hai.']] }]; } },
  { id: 'race', n: 'Ring Road Raja', at: 'gkmetro', by: 'Lovely Singh', pay: 3500, need: 'nehru', steps: () => [
    { say: [['Lovely', 'Meri gaadi modified hai. Horn bhi pressure wala.'], ['Lovely', 'IIT flyover tak. Haara toh momos tere.']] }, { spawn: 1, near: 'gkmetro', t: 'Get in the sedan (F)' }, { race: [-4300, -1120], t: 'Outer Ring Road to IIT', time: 300 }, { say: [['Lovely', 'Traffic zyada tha yaar. Kal phir se.']] }] },
  { id: 'aunty', n: 'Pinky Aunty Express', at: [180, 90], by: 'Pinky Aunty', pay: 1800, need: 'mummy', steps: () => [
    { say: [['Pinky Aunty', 'Beta, Lotus Temple chhod do. Uber cancel kar raha hai.'], ['Pinky Aunty', 'Aur dhyaan se. Meri kamar.']] }, { spawn: 2, near: [180, 90], t: 'Get in aunty\'s SUV (F)' }, { go: [1770, -2055], t: 'Drive to Lotus Temple. Three hard knocks and she walks.', soft: 3 }, { say: [['Pinky Aunty', 'Shaadi ka socha hai kabhi? Meri friend ki beti CA hai.']] }] },
  { id: 'cp', n: 'CP Chalein?', at: [-40, 70], by: 'Tanya', pay: 2500, need: 'nehru', steps: () => [
    { say: [['Tanya', 'CP chalte hain. Parking nahi milegi, metro lete hain.']] }, { region: 'cp', t: 'Go to Greater Kailash metro and travel to Rajiv Chowk', go: 'gkmetro' },
    { go: [-147, -61], in: 'cp', t: 'Pick up pastries at Wenger\'s, A Block' }, { go: [2, -45], in: 'cp', t: 'Meet everyone by Central Park' }, { say: [['Bunty', 'Bas yahi hai life. Pastry, CP aur jhanda.'], ['Tanya', 'Aur last metro 11 baje. Bhaago.']] }] },
];
export const FARE = ['Bhaiya, meter se chaloge?', 'Jaldi chalo, exam hai!', 'AC kyun nahi hai isme?', 'Left se nikal lo, main roz jaati hoon.', 'Bhaiya, speed breaker!', 'Chhutta nahi hai mere paas.'];
export const SHOUT = ['Andha hai kya?!', 'Dekh ke chala!', 'Tu jaanta nahi mera baap kaun hai!', 'Arre bhaisaab!', 'License hai?', 'Oye!'];
export const EAT = { momo: ['Steamed ya fried? Extra chutney free.', 40], chai: ['Kadak adrak wali chai. Sab set.', 15], golgappa: ['Ek sukhi papdi toh banti hai!', 30], paan: ['Meetha paan. Dheere dheere khana.', 25] };
