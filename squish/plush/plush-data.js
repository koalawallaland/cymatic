// The plush on the shop shelves. Art: squish/plush/art/<id>-0..3.webp
// (front, three-quarter, side, back), cut from turnaround sheets by tools/cut.py.
export const PLUSH = [
  {
    id: 'kt', name: 'KT', price: 8, tint: '#ffc9e3',
    tag: 'Silver swirl horns · pearly wings',
    lines: ['Hiii! ♡', 'Best hug ever!', 'Wanna be friends?', 'My wings go flap flap!', 'You found me!']
  },
  {
    id: 'koala', name: 'Koala', price: 5, tint: '#e8dccf',
    tag: 'The original koalawallaland koala',
    lines: ['Squeeze!', 'Koala cuddle!', 'G’day, mate!', 'Can I hold your hand?', 'Snuggle time!']
  },
  {
    id: 'boba', name: 'Boba', price: 5, tint: '#f4f1ff',
    tag: 'Fluffy Samoyed · professional good boy',
    lines: ['Woof! ♡', 'Fetch?!', 'Belly rub please!', 'Boop my nose!', '*happy wiggle*']
  },
  {
    id: 'sunny', name: 'Sunny', price: 6, tint: '#ffe7a8',
    tag: 'Runs the SQUISH! store',
    lines: ['Moo-velous!', 'Welcome to the shop!', 'Udderly cute!', 'Want a squishy too?', 'Sunshine hug!']
  },
  {
    id: 'grimboi', name: 'Grimboi', price: 7, tint: '#e8e4ec', credit: 'art by Joey',
    tag: 'The GAF skeleton · art by Joey',
    lines: ['Yo! ☝️', 'Rattle rattle!', 'Bone-afide hug!', 'Grim but cuddly!', 'GAF forever!']
  },
  {
    id: 'coco', name: 'Coco', price: 8, tint: '#ffd1e6',
    tag: 'Heart eyes · pink everything',
    lines: ['Hiii! 💗', 'Best friends forever!', 'Heart eyes for you!', 'Let’s play!', 'So squishy!']
  }
];

// Who rides in the pink truck on Plush Delivery (Koala and Sunny stay in the shop).
export const CREW = ['kt', 'coco', 'boba', 'grimboi'];

// A spot saved for the plush Coco designs next.
export const MYSTERY = {
  id: 'mystery', name: 'Coming soon', tag: 'A new friend is being sewn ✂︎',
  lines: ['Shhh… still being sewn!', 'Almost ready!', 'Who could it be?']
};

// Turntable frames: [view, mirrored]. Front → ¾ → side → back → side → ¾.
export const SPIN = [[0, false], [1, false], [2, false], [3, false], [2, true], [1, true]];

export const START_HEARTS = 3;
