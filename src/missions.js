// Story content. Every character here is fictional. Positions are metres from the middle of M Block Market.
import { BUY } from './shops.js';
const at = n => ({ shop: n });
export const HOME = [-202, 185];
export const MISSIONS = [
  { id: 'mummy', n: 'Mummy Ka Order', at: HOME, by: 'Mummy', pay: 500, steps: () => [
    { say: [['Mummy', 'Beta, uth gaye? Guests aa rahe hain. Theobroma se brownies le aao.'], ['Mummy', 'M Block Market. Scooty le jao. Aur helmet pehen ke!']] },
    { spawn: 5, near: HOME, t: 'Get on the scooty (F)' }, { go: at('Theobroma'), foot: 1, t: 'Ride to Theobroma, then walk in to the counter' },
    { say: [['Cashier', 'Four brownies. UPI ya cash?'], ['You', 'UPI. Scanner chal raha hai?'], ['Cashier', 'Nahi.']] }, { go: HOME, t: 'Take the brownies home. Gently.', soft: 4 }, { say: [['Mummy', 'Itni der? Chalo theek hai. Change kahan hai?']] }] },
  { id: 'dawai', n: 'Dadi Ki Dawai', at: [96, 62], by: 'Bunty', pay: 900, need: 'mummy', steps: () => [
    { say: [['Bunty', 'Bhai, Dadi ki BP ki goli khatam. Prem Medico band hone wala hai.'], ['Bunty', 'Aur bulb bhi le aana. J.B. Gupta se. Yellow wala, white nahi!']] },
    { go: at('PREM MEDICO'), foot: 1, t: 'Get Dadi\'s tablets from Prem Medico', time: 90 }, { say: [['Chemist', 'Strip lo, loose nahi milegi. Dadi ko namaste bolna.']] },
    { go: at('J.B. Gupta Hardware'), foot: 1, t: 'Buy a bulb at J.B. Gupta Hardware', time: 110 }, { say: [['Gupta ji', 'Yellow? Warm white bolte hain beta. Aur kuch? Fuse? Tape?']] },
    { go: [96, 62], t: 'Back to Bunty by the park' }, { say: [['Bunty', 'Yeh white hai. Chalo, Dadi ko dikhta bhi kahan hai.']] }] },
  { id: 'biscuit', n: 'Biscuit Kho Gaya', at: [22, 66], by: 'Tanya', pay: 1200, need: 'mummy', steps: () => [
    { say: [['Tanya', 'Biscuit bhaag gaya! Golden retriever, bahut friendly, bahut bewakoof.'], ['Tanya', 'Woh sirf khaane ke peeche jaata hai. Paw prints dhoondo.']] },
    { collect: [[45, 80], [150, 80], [205, -20], [120, -90], [-10, 60]], names: ['Half a momo by the park path', 'Muddy paws behind Blue Tokai', 'Chewed slipper by the east square', 'Aloo tikki plate in the back lane', 'Biscuit! Asleep outside Nik Baker\'s'], t: 'Search five spots around the market on foot' }, { say: [['Tanya', 'BISCUIT! Kahan tha tu? Bakery? Obviously bakery.']] }] },
  { id: 'cafe', n: 'Coffee Pe Charcha', at: [212, 42], by: 'Lovely Singh', pay: 1500, need: 'dawai', steps: () => [
    { say: [['Lovely', 'Blog start kiya hai. "Lovely Drinks Coffee." Paanch cafe, ek shaam.'], ['Lovely', 'Tu taste kar, main photo loonga.']] },
    { go: at('Third Wave Coffee'), foot: 1, t: 'Walk into Third Wave Coffee' }, { go: at("L'Opéra"), foot: 1, t: "Try L'Opéra next" }, { go: at('Chaayos'), foot: 1, t: 'Chai counts. Chaayos.' }, { go: at('Got Tea'), foot: 1, t: 'Got Tea, on the far row' }, { go: at('Wagh Bakri Tea Lounge'), foot: 1, t: 'Last one: Wagh Bakri Tea Lounge' },
    { say: [['You', 'Best tha pehla wala.'], ['Lovely', 'Photo toh aakhri mein aayi. Review ulta kar dete hain.']] }] },
  { id: 'aunty', n: 'Pinky Aunty Kitty Party', at: [170, 118], by: 'Pinky Aunty', pay: 1800, need: 'mummy', steps: () => [
    { say: [['Pinky Aunty', 'Beta, kitty party hai E Block mein. Driver ne chhutti maar li.'], ['Pinky Aunty', 'Aur dhyaan se. Dahi bhalle hain peeche.']] }, { spawn: 2, near: [170, 118], t: 'Get in aunty\'s SUV (F)' }, { go: [-213, -420], t: 'Pick up Rekha Aunty in E Block. Three hard knocks and they walk.', soft: 3 }, { say: [['Rekha Aunty', 'AC tez karo beta. Aur woh gaana band.']] }, { go: [330, 330], t: 'Drive both to the kitty party', soft: 3 }, { say: [['Pinky Aunty', 'Shaadi ka socha hai kabhi? Rekha ki beti CA hai.']] }] },
  { id: 'race', n: 'GK Ka Raja', at: [215, -62], by: 'Lovely Singh', pay: 3500, need: 'aunty', steps: () => [
    { say: [['Lovely', 'Meri gaadi modified hai. Horn bhi pressure wala.'], ['Lovely', 'Poore GK-2 ka ek chakkar. Speed breaker pe bhi brake nahi.']] }, { spawn: 1, near: [215, -62], t: 'Get in the sedan (F)' }, { race: [[330, 60], [470, 560], [60, 420], [-330, -10], [-150, -480], [180, -480], [240, -80]], t: 'One full lap of GK-2', time: 420 }, { say: [['Lovely', 'Traffic zyada tha yaar. Kal phir se.']] }] },
];
export const FARE = ['Bhaiya, meter se chaloge?', 'Jaldi chalo, exam hai!', 'AC kyun nahi hai isme?', 'Left se nikal lo, main roz jaati hoon.', 'Bhaiya, speed breaker!', 'Chhutta nahi hai mere paas.'];
export const SHOUT = ['Andha hai kya?!', 'Dekh ke chala!', 'Tu jaanta nahi mera baap kaun hai!', 'Arre bhaisaab!', 'License hai?', 'Oye!'];
export const EAT = { momo: ['Steamed ya fried? Extra chutney free.', 40, 'momos'], chai: ['Kadak adrak wali chai. Sab set.', 15, 'chai'], golgappa: ['Ek sukhi papdi toh banti hai!', 30, 'golgappe'], bhutta: ['Nimbu, namak, mirch. Garam hai, aaram se.', 40, 'bhutta'], nariyal: ['Malai wala doon ya paani wala?', 80, 'nariyal paani'], fruit: ['Meetha hai, guarantee. Kaat ke doon?', 60, 'fruit chaat'] };
export { BUY };
