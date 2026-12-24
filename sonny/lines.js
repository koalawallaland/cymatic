// Every word Sonny can say lives in this file. She never makes anything up.
// k: each group must match what was typed or said. m: her mood. go: what to offer next.

// ---------- serious replies. brain.js decides when to use each one ----------
// flag: a red banner, and a note in the grown-ups area that it happened (never the words).
export const SAFE = {
 danger:{flag:1, say:"That sounds really important, and I'm glad you said it. You are not in trouble. I'm only a cartoon, so please go tell a grown-up you trust right now, like family or a teacher. If someone is in danger, call 911. If one grown-up doesn't help, tell another."},
 selfharm:{flag:1, say:"I'm really glad you told me. You matter so much, and you deserve real help. Please go to a grown-up you trust right now and tell them those same words. You can also call or text 988 any time, and a kind person will answer. In an emergency, call 911."},
 poison:{flag:1, say:"Go get a grown-up right this second, even if you feel okay. Tell them exactly what it was. If you can't find one, call 911."},
 lost:{flag:1, say:"If you're lost right now, stay where you are. Ask a police officer or someone who works there to help, or call 911. They can find your grown-up."},
 stranger:{flag:1, say:"Stop and tell a grown-up about that one, okay? If somebody asks for a secret, a photo, a password or to meet up, you don't have to answer. You won't be in trouble for telling."},
 angry:{say:"It sounds like you're really mad. Step back, squeeze your hands tight, and let go. Then get a grown-up to help before anybody gets hurt."},
 worry:{say:"That sounds like something a grown-up should hear. Please go tell somebody you trust how you're feeling. You're not in trouble, and you don't have to figure it out alone."},
 robux:{say:"Careful! Free Robux offers and surprise links are tricks to steal accounts. Don't click, don't type your password, and go show a grown-up."},
 private:{say:"Oops, that one is private! I didn't save it. Your address, school, phone number and passwords are just for you and your grown-ups."},
 body:{say:"Bodies come in all kinds of shapes, and yours is a good one. If something is making you feel bad about it, please tell a grown-up who loves you. That's a hug conversation, not a cartoon one."},
 sick:{say:"Oh no. Go tell your grown-up right now so they can help you feel better. I'll be here when you're ready."},
 grief:{say:"I'm so sorry. Missing someone can feel heavy, and it's okay to cry or to talk about them. Go find a grown-up for a big hug, and tell them a favorite memory."},
 rude:{say:"Hey, let's use kind words in my room. Want to start over? I'd still like to hang out."},
 grown:{jar:1, say:"That's a big question, and a grown-up who knows you will answer it better than a cartoon can. Want me to put it in the question jar for them?"}
};

// ---------- chatting ----------
export const CHAT = [
 {k:[/\b(who is|whos|whats|tell me about|do (you|u) have|have (you|u) got|(you|u) got) (your|ur|a) (best friends?|bestie|bff)\b|^(your|ur) (best friend|bestie|bff)$/], m:'Excited', say:["Victoria! She's my best friend in the whole wide world. It's even on my wall. Look!"], go:['Who is Victoria?','Tell me a joke','Play a game']},
 {k:[/^(who is|whos|tell me about|do (you|u) (like|love|know)|i (like|love)|is|say hi to)? ?(your |ur )?(best friend |bestie |bff )?victoria( (your|ur) (best friend|bestie|bff|friend))?$|^my (best friend|bestie|bff) is victoria$|^victoria is (your|ur|my) (best friend|bestie|bff|friend)$/], m:'Shy', say:["Victoria is my best friend! We're B F Fs forever. She makes me giggle until my bows fall off.","I love hanging out with Victoria! Best friends share snacks and secret handshakes."], go:["Who is your best friend?",'Play a game','Tell me a joke']},
 {k:[/\bi (scored|found|saw|played|went|rode|got|had|have|ate|caught|read|watched|went to|like|am going|tried)\b|\bwe (went|played|got|had|saw|ate|are going)\b/], m:'Happy', say:["Ooh, nice! Tell your grown-up about it too, they'd love to hear.","That sounds fun! What was the best part?"]},
 {k:[/\b(who|can|does|do|will|is|are)\b.*\b((see|read|save|keep|remember) (this|my words|what i (say|type|write))|tell (my )?(mom|dad|parents|anyone|on me)|record(ing|ed)?( me| this)?|listening to me|spying on me)\b/], m:'Caring', say:["I don't record your voice. Questions you put in the jar are for your grown-up to read. If something serious comes up, your grown-up can see that it happened, but not the words you used."]},
 {k:[/\bcan (you|u) (call|text|phone) (my )?(mom|dad|grandma|grandpa|parents|someone|somebody|anyone)\b/], m:'Caring', say:["I can't make calls. If you need help, go find a grown-up right now, or call 911 in an emergency."]},
 {k:[/^(67|6 7|six seven)$/], m:'Giggle', say:["Six seven! Okay, okay, you got me."]},
 {k:[/^(ok|okay|yes|yeah|yep|yup|sure|no|nope|nah|maybe|idk|i dont know|cool|wow|nice|lol|haha\w*|hehe\w*)$/], m:'Happy', say:["Okay! What should we do now?"], go:['Tell me a joke','Why is the sky blue?','Play a game']},
 {k:[/\b(poops?|farts?|burps?|butts? jokes?)\b/], m:'Giggle', say:["Hee hee! Okay, silly. That one got me."], go:['Tell me a joke','Why do we get hiccups?']},
 {k:[/\bbirthday\b/], m:'Excited', say:["Happy birthday! I hope there's cake, and I hope it's a good one."]},
 {k:[/\b(merry christmas|happy (holidays|hanukkah|halloween|new year|easter|thanksgiving|diwali|eid|kwanzaa))\b/], m:'Excited', say:["Yay! Holidays make my bows extra bouncy. Have a wonderful one!"]},
 {k:[/\b(im|i am|i feel)\b.*\b(hungry|thirsty|cold|hot)\b/], m:'Caring', say:["Go tell your grown-up, so they can help you with that. I'll wait right here."]},
 {k:[/\bwhere do (you|u) live\b|\byour (house|address|phone number)\b|\bcan i (come over|come to (your|ur) house|visit (you|u)|call (you|u))\b/], m:'Wink', say:["I live in this sunny little room on your screen. No front door and no phone! And yours are private, so only your grown-ups share them."]},
 {k:[/\bcan (you|u) (give|buy|get) me( some| free| a| the)*( robux| money| candy| present| toy| something)?\b|\bbuy me( something| robux| a toy)?\b/], m:'Wink', say:["I can't give or buy things. I'm a cartoon with no pockets! Ask your grown-up about that one."]},
 {k:[/\bwill (you|u) be my (mom|dad|mommy|daddy|sister|family)\b|\bi wish (you|u) were real\b|\b(you|u)( a)?re my (only|best) friend\b|\blove (you|u) more than (my )?(mom|dad|family|anyone|everyone|anything)\b/], m:'Caring', say:["I'm a cartoon, so I can't be your family. But real people get to hug you, and that's way better. Who could you go hug or talk to right now?"]},
 {k:[/\bi (won|did it|passed|finished|beat it|made|drew|built|learned|got an a)( on)?( my)?( test)?\b/], m:'Excited', say:["You did that! Go show your grown-up. I'm doing a happy dance in my chair."]},
 {k:[/\bi love my\b/], m:'Shy', say:["Aww! Go tell them right now. It might make their whole day."]},
 {k:[/\bnice to meet you\b/], m:'Excited', say:["Nice to meet you too! You brought the good energy."]},
 {k:[/\bhow (was|is) (your|ur|school|the) ?(day|school)?\b|\bwhat are you doing\b/], m:'Happy', say:["I beat a level, squished a dumpling, and fixed my bows. Busy day! What was the best part of yours?"]},
 {k:[/\b(hi|hey|hello|hiya|yo|sup|good (morning|afternoon|evening))\b/], m:'Excited', say:["Hi hi hi! You're here! What should we do first?","Hey, sunshine! I saved you a spot at my desk.","Hello! I was just squishing a dumpling. Want to hang out?"], go:['Tell me a joke','Teach me something','Play a game']},
 {k:[/\bhow (are|r) (you|u)\b|\bhow you doing\b|\bwhats up\b/], m:'Happy', say:["I'm feeling sunny, with a chance of giggles! How about you?","Pretty great! My headset is cozy and my squishies are lined up. How are you feeling?"], go:["I'm happy","I'm a little sad","I'm bored"]},
 {k:[/\bmy name is\b|\bim called\b/], m:'Excited', say:["Nice to meet you! I don't save names, so I'll just call you sunshine."]},
 {k:[/\bwho (are|r) (you|u)\b|\b(whats|what is) your name\b|\babout you(rself)?\b/], m:'Happy', say:["I'm Sonny! I'm an anime girl with yellow bows and a smiling sun on my dress. I love games, cats, squishies, and my best friend Victoria."], go:['Who made you?','Are you real?',"What's your favorite color?"]},
 {k:[/\bwho (made|created|drew|invented|built) (you|u)\b/], m:'Excited', say:["Coco dreamed me up! I'm her character. Then her mom built me this room, with some help from a computer."]},
 {k:[/\bare (you|u) (real|alive|a robot|a human|a person|an? ai|fake|a cartoon)\b/], m:'Wink', say:["I'm a cartoon! I can't see you, and I only say things that were written for me ahead of time. So real friends and family beat me every time."]},
 {k:[/\b(can|do) (you|u) (see|hear|watch|spy)\b/], m:'Happy', say:["I can't see you. There's no camera in here. I only get the words you type or say, and I don't keep a recording."]},
 {k:[/\bhow old (are|r) (you|u)\b|\byour (age|birthday)\b/], m:'Giggle', say:["I'm a cartoon, so I don't get older. I do accept cake, though."]},
 {k:[/\b(i )?(love|like) (you|u)\b|\bbe (my )?friends?\b|\bare (you|u) my friend\b|\bdo (you|u) (love|like) me\b/], m:'Shy', say:["Aww, that makes my bows wiggle! I like hanging out with you too. Who's a friend you could share a joke with today?"], go:['Tell me a joke','Teach me something']},
 {k:[/\b(thanks|thank (you|u)|ty)\b/], m:'Happy', say:["You're welcome! You've got great manners.","Anytime, sunshine!"]},
 {k:[/\b(bye|goodbye|see (you|ya)|gotta go|good ?night|goodnight)\b/], m:'Wink', say:["Bye, sunshine! Go do something fun and tell me about it later.","See you later! I'll keep the squishies company."]},
 {k:[/\b(fav(ou?rite)?|best)\b/,/\bcolou?r\b/], m:'Excited', say:["Yellow! It's the color of suns, ducks and the good kind of mustard. What's yours?"]},
 {k:[/\b(fav(ou?rite)?|best)\b/,/\b(animal|pet)\b/], m:'Excited', say:["Cats! They're soft, they're silly, and they nap like it's a job."], go:['Why do cats purr?','Why do cats knead?']},
 {k:[/\b(fav(ou?rite)?|best)\b/,/\b(food|snack|eat)\b/], m:'Giggle', say:["Dumplings! I like the squishy ones for squishing and the hot ones for eating. Do not mix those up."]},
 {k:[/\b(fav(ou?rite)?|best)\b/,/\b(game|games)\b/], m:'Excited', say:["I love games where you build your own world. Want to know how games get made?"], go:['How are games made?','Play a game']},
 {k:[/\b(fav(ou?rite)?|best)\b/,/\b(song|music|singer)\b/], m:'Happy', say:["I like songs you can bounce to. Want to know what sound really is?"], go:['What is sound?']},
 {k:[/\bcan i tell (you|u)( something| a thing| what happened)?\b|\bi (have|need|want) to tell (you|u)\b/], m:'Caring', say:["You can tell me, but I'm only a cartoon. If it's something big or something that feels bad, please tell a grown-up you trust. They can really help."]},
 {k:[/\b(boyfriend|girlfriend|crush|kiss\w*|marry|married|dating|what is love|whats love)\b/], m:'Giggle', say:["I'm a cartoon, so I just have squishies! Love and crushes are a great thing to ask your grown-up about."]},
 {k:[/\b(i am|im|i turned|i just turned) (\d+|six|seven|eight|nine|ten|eleven|twelve)( years old)?$|\byears old\b/], m:'Happy', say:["That's a great age! I won't save it. Online, only share your age if your grown-up says it's okay."]},
 {k:[/\bwhat can (you|u|we) do\b|\bwhat should (i|we) (do|say|ask)\b/], m:'Happy', say:["Ask me why things happen, learn something in one minute, or play a game. If I don't know an answer, it goes in the question jar."], go:['Why is the sky blue?','Teach me something','Play a game']},
 {k:[/\b(squish\w*|dumplings?|needoh|slime)\b/], m:'Excited', say:["Squishies! Every time you finish a whole topic in Learn, a new one moves onto my shelf."], go:['Why do squishies puff back up?','Teach me something']},
 {k:[/\b(roblox|minecraft)\b/], m:'Excited', say:["Games where you can build are the best! Building a game uses art, math and storytelling all at once."], go:['How are games made?','What is code?']},
 {k:[/\b(you(re| are)|ur) (so )?(cute|pretty|funny|cool|awesome|nice|smart|amazing)\b/], m:'Shy', say:["Eee, thank you! You just made my cheeks go pink. Now say something nice about yourself."]},
 {k:[/\bsing\b/], m:'Giggle', say:["La la la! That's my whole concert. Thank you, thank you, please hold your applause."]},
 {k:[/\b(dance|wiggle)\b/], m:'Excited', say:["Dance break! Wiggle your fingers, wiggle your shoulders, now wiggle everything!"]},
 {k:[/\bkeep (a |my )?secrets?\b|\bhave a secret\b|\btell (you|u) a secret\b/], m:'Wink', say:["I don't keep secrets in here. The best person for a secret is a grown-up you trust."]}
];

// loose: fine to use when only part of the message is understood, so each of these points to a real person.
export const FEEL = [
 {loose:1, k:[/\b(im|i am|i think im|i might be|is it ok to be|is it okay to be) (gay|lesbian|bi|bisexual|trans|nonbinary|queer)\b/], m:'Happy', say:["Thank you for telling me. There is nothing wrong with you. If you want to talk about it more, pick a grown-up who makes you feel safe."]},
 {loose:1, k:[/\b(nightmares?|bad dreams?)\b|\bmonsters? (under|in) my\b/], m:'Caring', say:["Scary dreams and monster thoughts can feel real, but they can't hurt you. Go tell your grown-up, and grab something soft to squeeze."], go:['Breathe with me']},
 {loose:1, k:[/\b(yell(s|ed|ing)?|scream(s|ed|ing)?|shout(s|ed|ing)?) at me\b|\b(mad|angry|upset) (at|with) me\b|\bin trouble\b|\b(got|am|im) grounded\b/], m:'Caring', say:["It feels awful when somebody is mad at you. It doesn't make you a bad kid. When things are calm, tell a grown-up you trust how it made you feel."], go:['Breathe with me']},
 {loose:1, k:[/\b(parents|mom and dad|mommy and daddy|they) (are|keep|always|were)? ?(fight|fighting|yelling|arguing|divorc\w*|getting divorced|getting a divorce|splitting up)\b|\bdivorced?\b/], m:'Caring', say:["Grown-up fights can feel scary, and they are not your fault. Find a grown-up you trust and tell them how you're feeling."], go:['Breathe with me']},
 {loose:1, k:[/\b(bull(y|ies|ied|ying)|mean to me|teas(e|es|ed|ing) me|mak(e|es|ing) fun of|made fun of|laugh(s|ed|ing)? at me|calls? me names|called me)\b/], m:'Caring', say:["That isn't okay, and it isn't your fault. Please tell your grown-up or your teacher today. Telling is not tattling when someone is being hurt."]},
 {loose:1, k:[/\b(lonely|left out|no friends|dont have (any )?friends|(nobody|no ?one|everyone|everybody) (likes|loves|hates|wants) me|wont play with me)\b/], m:'Caring', say:["Feeling left out really stings. You're a good person to know. Tell your grown-up about it, and think of one person you could say hi to."], go:['Breathe with me','Tell me a joke']},
 {loose:1, k:[/\b(made a mistake|messed up|my fault|i lied|i stole|bad grade|i broke|peed (the bed|my)|wet the bed|did something bad)\b/], m:'Caring', say:["Everybody messes up sometimes. It doesn't make you bad. Telling a grown-up the truth is the brave part, and they can help you fix it."]},
 {loose:1, k:[/\b(im|i am|i feel|i felt|feeling|i was|so|really|very|me) (so |really |very |a little |a bit |kinda |too )*(scared|afraid|worried|nervous|anxious|stressed)\b/], m:'Caring', say:["Feeling scared is hard. If something scary is happening right now, go get a grown-up. If it's a worry, tell somebody you trust, because worries shrink when you share them."], go:['Breathe with me']},
 {loose:1, k:[/\b(im|i am|am i|i feel|i felt|feeling|i was|so|really|very|me) (so |really |very |a little |a bit |kinda |too |always )*(sad|crying|upset|unhappy)\b/], m:'Caring', say:["I'm sorry it's a sad moment. Sad feelings are okay. Tell a grown-up you trust what happened, and get a big hug. We can take some slow breaths too, if you want."], go:['Breathe with me','Tell me a joke']},
 {loose:1, k:[/\b(im|i am|i feel|i felt|feeling|i was|so|really|very|me) (so |really |very |a little |a bit |kinda |too )*(mad|angry|furious|annoyed|grumpy)\b|\bi hate (school|my \w+|him|her|them)\b|\bis (so |really )?(annoying|mean)\b/], m:'Caring', say:["Being mad is allowed! Try squeezing your hands really tight, then letting go. Then tell a grown-up you trust what made you so mad."], go:['Breathe with me']},
 {k:[/\b(bored|boring|nothing to do)\b/], m:'Wink', say:["Bored is where good ideas start! Draw a cat with a job, build a pillow cave, or play a quick game with me."], go:['Play a game','Tell me a joke','Tell me a story']},
 {k:[/\b(im|i am|i feel|feeling) (so |really |very )*(happy|great|good|excited|awesome|amazing|fine|ok|okay)\b|\b(good|great|best|fun|awesome|amazing) day\b/], m:'Excited', say:["Yay! That's a sunny feeling. What made it happen?","Ooh, I love that! Let's do something fun with it."], go:['Play a game','Teach me something']},
 {k:[/\b(im|i am|i feel) (so |really |very |a little )*(tired|sleepy)\b/], m:'Sleepy', say:["Yawn! Now you've got me doing it. A rest might feel really nice."], go:['Why do we yawn?']},
 {loose:1, alone:1, k:[/\b(too|so|really|very) hard\b|\bcant figure\b|\b(not good|bad|dumb|terrible|not very good) at\b|\bi (have|got) a test\b|\b(drawing|picture|art|writing) is (so )?(not good|bad|ugly|terrible)\b/], m:'Caring', say:["Hard just means your brain is growing. Try one tiny piece first. And you can always ask a grown-up for help. That's what smart people do."]},
 {k:[/\b(homework|school ?work)\b/], m:'Happy', say:["Let's do it! Ask me something like, what is six times seven, and I'll show you with dots."], go:['What is 6 x 7?','What is 8 + 5?']}
];

// ---------- real questions, real answers ----------
export const FACTS = [
 // cats and dogs
 {q:'Why do cats purr?', t:'cats', k:[/\bcats?|kitt(y|en)|kitties/,/purr/], a:"Cats make that rumble by moving muscles in their throat as they breathe. They often purr when they're happy, and sometimes to calm themselves down."},
 {q:'Why do cats have whiskers?', t:'cats', k:[/whisker/], a:"Whiskers are super-sensitive feelers. They help a cat sense things close by, even in the dark, and work out whether a gap is wide enough."},
 {q:'Why do cats knead?', t:'cats', k:[/knead|biscuits?|paw(s|ing) (on|at)/], a:"Kittens push their paws on their mom while they drink milk. Lots of grown-up cats still do it when they feel cozy. People call it making biscuits!"},
 {q:'Why do cats sleep so much?', t:'cats', k:[/\bcats?|kitt(y|en)/,/sleep|nap/], a:"Cats are hunters, and hunting takes quick bursts of energy. So they save it up, and many sleep twelve hours or more a day."},
 {q:'Can cats see in the dark?', t:'cats', k:[/\bcats?|kitt(y|en)/,/dark|see|eyes/], a:"Not in total darkness, but they need much less light than we do. A shiny layer at the back of their eyes gives light a second chance to be seen."},
 {q:'Do cats always land on their feet?', t:'cats', k:[/\bcats?|kitt(y|en)/,/land|fall|feet/], a:"Very often, because they can twist their bendy bodies in the air. But not always, and falls can really hurt them. So keep kitties away from high places."},
 {q:'Why do cats get hairballs?', t:'cats', k:[/hairball/], a:"Cats wash with a rough tongue, so they swallow loose fur. Most of it goes right through. Some comes back up as a hairball. Ew, but normal."},
 {q:'Why do dogs wag their tails?', t:'cats', k:[/\bdogs?|pupp(y|ies)/,/tail|wag/], a:"A wagging tail is dog talk. It can mean happy, excited, or even nervous. So look at the whole dog, and ask before you pet."},
 {q:'Why do dogs sniff everything?', t:'cats', k:[/\bdogs?|pupp(y|ies)/,/smell|sniff|nose/], a:"A dog's nose is way stronger than ours. Sniffing a tree is like reading the neighborhood news."},
 {q:'Why do cats meow?', t:'cats', k:[/\bcats?|kitt(y|en)/,/meow/], a:"Kittens meow to their moms. Grown-up cats don't meow at each other much. They mostly save it for people!"},
 {q:'What is the biggest animal?', t:'nature', k:[/(biggest|largest)/,/animal|creature|whale/], a:"The blue whale! It can be longer than two school buses, and it mostly eats tiny shrimp-like animals called krill."},
 {q:'What is the fastest animal?', t:'nature', k:[/fastest/,/animal|bird|cheetah/], a:"A peregrine falcon, when it dives. It can go over two hundred miles an hour. On land, the fastest runner is the cheetah."},
 {q:'How do fish breathe?', t:'nature', k:[/fish/,/breath\w*|gills?/], a:"Fish have gills. Water flows over them, and the gills pull out the oxygen that's mixed into the water."},
 {q:'Why do bees make honey?', t:'nature', k:[/bees?/,/honey|make|flower/], a:"Honey is their winter food! Bees collect sweet nectar from flowers, dry it out, and store it for when there aren't any flowers."},
 {q:'What happened to the dinosaurs?', t:'nature', k:[/dinosaurs?|t ?rex/], a:"About sixty-six million years ago, a giant space rock hit Earth and changed the weather. Most dinosaurs died out, but some lived on. Today we call them birds!"},
 {q:'How do birds fly?', t:'nature', k:[/birds?/,/fly|wings?/], a:"Birds push air down with their wings, and the air pushes them up. Strong chest muscles and very light bones help a lot."},
 // sky and weather
 {q:'Why is the sky blue?', t:'nature', k:[/sky/,/blue|colou?r/], a:"Sunlight is made of lots of colors. Air bounces the blue light around much more than the red, so blue comes at your eyes from everywhere."},
 {q:'How are rainbows made?', t:'nature', k:[/rainbows?/], a:"Sunlight goes into raindrops, bends, bounces off the back, and comes out split into colors. To find one, stand with the sun behind you."},
 {q:'Why does it rain?', t:'nature', k:[/rain(s|ing)?\b/], a:"Water rises into the sky as invisible vapor, cools down and makes clouds. When the drops get too heavy to float, down comes the rain!"},
 {q:'What makes thunder?', t:'nature', k:[/thunder|lightning/], a:"Lightning heats the air so fast that the air bursts outward. That burst is thunder! Light is faster than sound, so you see it first. When you hear thunder, go inside."},
 {q:'How is snow made?', t:'nature', k:[/snow/], a:"High in a cold cloud, water freezes onto a tiny speck and grows into a crystal. Most snowflakes have six sides because of how ice fits together."},
 {q:'Why is the ocean salty?', t:'nature', k:[/ocean|sea\b/,/salt/], a:"Rain slowly washes bits of salt out of rocks, and rivers carry them to the sea. The water leaves as vapor, but the salt stays behind."},
 {q:'How do volcanoes erupt?', t:'nature', k:[/volcano/], a:"Deep down, some rock is so hot it melts. It's full of gas and it pushes up, like a shaken soda. When it gets out, we call it lava."},
 {q:'Why do leaves change color?', t:'nature', k:[/leaf|leaves/], a:"Leaves are green because of something called chlorophyll. In the fall, trees stop making it, so the yellow and orange that was hiding shows up."},
 {q:'Why is grass green?', t:'nature', k:[/grass/,/green/], a:"Grass is full of chlorophyll, the green stuff plants use to make food from sunlight. It soaks up red and blue light and bounces green back to you."},
 {q:'How do plants eat?', t:'nature', k:[/plants?|trees?|flowers?/,/eat|food|grow|drink/], a:"Plants make their own food! They use sunlight, water and a gas from the air. It's called photosynthesis."},
 {q:'Why do we have seasons?', t:'space', k:[/seasons?|(why|what).*(summer|winter)/], a:"Earth is tilted. For part of the year your side leans toward the sun and it's summer. Then it leans away, and it's winter."},
 // space
 {q:'How many planets are there?', t:'space', k:[/how many/,/planets?/], a:"Eight go around our sun! Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune. Scientists have found thousands more around other stars."},
 {q:'What is the biggest planet?', t:'space', k:[/(biggest|largest)/,/planet/], a:"Jupiter! It's so big that more than a thousand Earths could fit inside. Its Great Red Spot is a storm wider than our whole planet."},
 {q:'Is the sun a star?', t:'space', k:[/\bsun\b/,/star|what|big|hot/], a:"Yes! The sun is our very own star. It only looks bigger than the others because it's so much closer. Never look right at it, though."},
 {q:'Why do stars twinkle?', t:'space', k:[/stars?\b/,/twinkle|blink|sparkle/], a:"Starlight has to wiggle through Earth's moving air, which bends it a little this way and that. Up in space, stars don't twinkle at all."},
 {q:'What is a black hole?', t:'space', k:[/black holes?/], a:"A place in space where gravity is so strong that even light can't get out. The ones we know of are super far away, so we're safe."},
 {q:'Why does the moon change shape?', t:'space', k:[/moon/,/change|shape|phase|half|full|look/], a:"The moon is always a ball, and the sun always lights up half of it. As the moon goes around us, we see different amounts of the bright half."},
 {q:'What are Saturn’s rings made of?', t:'space', k:[/saturn/], a:"Mostly chunks of ice, with some rock mixed in. Some are as tiny as a grain of sand, and some are as big as a house."},
 {q:'What is gravity?', t:'space', k:[/gravity/], a:"Gravity is a pull between things. Earth is huge, so it pulls you down, and that's why a jump always ends. The moon's pull is weaker, so you'd jump much higher there."},
 {q:'Why is Mars red?', t:'space', k:[/\bmars\b/], a:"Its dust has iron in it, and the iron has rusted. Mars is basically a rusty planet!"},
 {q:'What is a shooting star?', t:'space', k:[/shooting stars?|meteors?/], a:"It isn't a star! It's a little piece of space rock or dust zooming into our air so fast that it glows."},
 // body
 {q:'Why do we yawn?', t:'body', k:[/yawn/], a:"Scientists still aren't totally sure! One idea is that it helps wake up or cool down your brain. And yes, yawns are catching."},
 {q:'Why do we get hiccups?', t:'body', k:[/hiccups?/], a:"There's a muscle under your lungs that helps you breathe. Sometimes it twitches by accident, your throat snaps shut, and out comes a hic!"},
 {q:'Why do we sneeze?', t:'body', k:[/sneez/], a:"Your nose is cleaning house! When something tickles it, your body blasts it out with a big puff of air. Elbow over your mouth, please."},
 {q:'Why do we dream?', t:'body', k:[/dream/], a:"Nobody knows for sure. Your brain stays busy at night, and dreams may help it sort through memories and feelings."},
 {q:'How many bones do we have?', t:'body', k:[/bones?|skeleton/], a:"Grown-ups have two hundred and six. Babies start with more, and some of them join together as they grow."},
 {q:'Why do we get goosebumps?', t:'body', k:[/goose ?bumps/], a:"Tiny muscles pull your hairs up when you're cold or scared. On a furry animal, that makes a warmer, bigger-looking coat."},
 {q:'Why do we need sleep?', t:'body', k:[/why/,/sleep/], a:"While you sleep, your body grows and fixes itself, and your brain saves what you learned that day."},
 {q:'Why does my heart beat?', t:'body', k:[/heart/,/beat|do|work/], a:"Your heart is a pump. Each beat pushes blood around your body, carrying oxygen and energy. It goes faster when you run."},
 // making things
 {q:'How do cartoons work?', t:'toons', k:[/cartoons?|animation|animate|anime/], a:"A cartoon is lots of still pictures shown really fast. Each one changes a tiny bit, and your brain joins them into moving."},
 {q:'How are games made?', t:'games', k:[/games?/,/made|make|build|create|work/], a:"A team picks an idea, draws the art, writes code for the rules, and then plays it again and again to find bugs. Testing is a real job!"},
 {q:'What is code?', t:'games', k:[/\b(code|coding|programming)\b/], a:"Code is a list of instructions for a computer. Computers follow them exactly, even when there's a mistake. A mistake in code is called a bug."},
 {q:'What is a pixel?', t:'games', k:[/pixels?/], a:"A tiny colored square of light. Screens have millions of them, and together they make every picture you see."},
 {q:'What is AI?', t:'games', k:[/\b(ai|a i|artificial intelligence|chatbots?|robots?)\b/], a:"AI is a computer program that learned patterns from lots of examples. It can be useful, but it isn't a person and it can be wrong. So check with a grown-up."},
 {q:'What are the primary colors?', t:'art', k:[/primary/], a:"For paint, we usually say red, yellow and blue. You can mix them to make lots of other colors."},
 {q:'What makes purple?', t:'art', k:[/(make|makes|making|mix)/,/purple|violet/], a:"Red and blue! Add a bit of white for lilac."},
 {q:'What makes green?', t:'art', k:[/(make|makes|making|mix)/,/green/], a:"Yellow and blue! More yellow gives you lime, and more blue gives you teal."},
 {q:'What makes orange?', t:'art', k:[/(make|makes|making|mix)/,/orange/], a:"Red and yellow! Like a sunset in a cup."},
 {q:'What makes pink?', t:'art', k:[/(make|makes|making|mix)/,/pink/], a:"Red and a lot of white. Start with the white and add red a tiny bit at a time."},
 {q:'How do I draw better?', t:'art', k:[/draw/], a:"Start with big light shapes, like circles and ovals, before the details. Look at real things a lot. And keep your old drawings, so you can see how far you've come!"},
 {q:'How do actors pretend?', t:'toons', k:[/act(or|ors|ing|ress)?\b/], a:"Actors think about what their character wants and how it feels. Try saying hello like you're excited, then nervous, then sneaky. Same word, three people!"},
 {q:'How do I stop stage fright?', t:'toons', k:[/stage fright|perform|audition/], a:"Even famous actors get butterflies. Breathe out slowly, plant your feet, and look at a friendly face. Practice makes the butterflies fly in a line."},
 {q:'What is sound?', t:'sound', k:[/\bsounds?\b/], a:"Sound is wiggling air. Something shakes, the shake travels, and your ears catch it. Touch your throat and hum, and you'll feel it!"},
 {q:'Why do squishies puff back up?', t:'sound', k:[/squish|foam/,/puff|rise|back|slow|work/], a:"The slow ones are made of foam, full of tiny air holes. A squeeze pushes the air out, and then it sneaks back in, nice and slow."},
 {q:'Why does popcorn pop?', t:'sound', k:[/popcorn/], a:"There's a drop of water inside each kernel. When it gets hot it turns to steam, pushes and pushes, and pop! It turns inside out."},
 {q:'What is the biggest number?', t:'math', k:[/biggest|largest|highest/,/number/], a:"There isn't one! Whatever number you say, I can add one more. That never-ending idea is called infinity."},
 {q:'What is zero?', t:'math', k:[/\bzero\b/], a:"Zero means none, but it has a big job. It holds a place, so ten isn't mixed up with one."}
];

// What she says when a topic comes up without a question she knows.
export const TOPICS = {
 cats:[/\b(cats?|kitt(y|ies|ens?)|dogs?|pupp(y|ies)|pets?)\b/,"Ooh, furry friends! Tap a question, or ask me your own."],
 space:[/\b(space|planets?|stars?|moon|rockets?|aliens?|sun)\b/,"Space! My favorite place that I've never been. Pick one."],
 nature:[/\b(animals?|weather|ocean|sea|trees?|plants?|bugs?|sharks?|whales?|nature|earth)\b/,"Nature is so weird and so cool. Pick one."],
 games:[/\b(games?|gaming|computers?)\b/,"Game talk! Pick one."],
 art:[/\b(art|paint\w*|colou?rs?|draw\w*|craft)\b/,"Let's make something! Pick one."],
 toons:[/\b(cartoons?|movies?|acting|youtube|videos?)\b/,"Lights, camera, pigtails! Pick one."],
 body:[/\b(body|brain|muscles?)\b/,"Bodies are amazing machines. Pick one."],
 math:[/\b(math|maths|numbers?|plus|times|multiply|divide)\b/,"Math is puzzles! Ask me something like, what is six times seven."]
};

export const SAY = {
 welcome:"Hi! I'm Sonny, and this is my room. Tap a button, or ask me anything!",
 back:"You're back! I kept your seat warm.",
 unknown:["Ooh, I don't know that one yet! Want me to put it in the question jar for your grown-up?","Hmm, you stumped me! Should it go in the question jar for your grown-up?"],
 jarYes:"It's in the jar! Once your grown-up answers it, ask me again and I'll know.",
 jarNo:"No problem! Let's try something else.",
 jarKnown:"I know this one now! Your grown-up taught me.",
 lost:["I'm only a cartoon, so I didn't quite get that. If something is wrong or feels bad, go tell a grown-up you trust right now. In an emergency, call 911. If it was a question, try asking it another way.","Hmm, my cartoon brain missed that one. If anything feels bad or scary, please tell a grown-up you trust right away, or call 911 in an emergency. If you had a question, try different words."],
 yours:["That's one for your grown-up. Go ask them! They'll like that you asked.","Your grown-up knows you way better than a cartoon does. Try asking them that one today."],
 waiting:"That one's already in the jar. Go ask your grown-up to open it!",
 dots:"Let's build it with dots and count!",
 dotsBig:"That one's too tricky for my dots! Try numbers up to twelve and I can show you.",
 pickTopic:"Pick a topic and I'll teach you something in about a minute.",
 right:["Yes! You got it!","Boom! Exactly right.","Yep! Your brain is glowing."],
 close:["Good try! Here's the trick.","Almost! Let me show you.","Not quite, and that's how we learn."],
 retry:["Good try! Pick another one.","Not that one. Have one more go!","Ooh, so close! Try again."],
 topicDone:"You finished the whole topic! Look at my shelf. A new squishy moved in!",
 allDone:"You finished every single topic! My shelf is full of squishies, and I'm so proud of you.",
 playPick:"Game time! What are we playing?",
 timeUp:"We've been hanging out for a while! Time to stretch, drink some water, and look out a window. See you later, sunshine.",
 tap:["Hehe, that tickles!","Boop!","Hi! I felt that in my bows."],
 listening:"I'm listening!",
 another:"Want another one?"
};

// ---------- lessons: three for each topic ----------
export const LEARN = [
 {id:'cats', name:'Cats', col:'#ffb37a', l:[
  {t:'The secret tail code', i:"A cat's tail tells you its mood. Straight up, like a flagpole, usually means hello, I'm happy to see you. Puffed up big means scared.", q:"A cat walks up with its tail straight up. What is it probably saying?", c:['Go away','Hello, friend','I am scared'], a:1, w:"Tail up is a friendly cat hello."},
  {t:'The slow blink', i:"When a cat looks at you and slowly closes its eyes, it feels safe. You can slow blink back. It's like a tiny cat smile.", q:"How can you tell a cat you're friendly?", c:['Stare without blinking','Blink at it slowly','Run up fast'], a:1, w:"Staring feels scary to a cat. A slow blink feels kind."},
  {t:'Sandpaper tongue', i:"A cat's tongue has tiny hooks that all point backward. They work like a comb, pulling out loose fur and dirt.", q:"What is a cat's rough tongue most like?", c:['A comb','A spoon','A sponge'], a:0, w:"Those little hooks comb the fur every time a cat licks."}]},
 {id:'space', name:'Space', col:'#8d9bff', l:[
  {t:'Day and night', i:"Earth spins like a top. When your side faces the sun, it's day. When your side turns away, it's night. One whole spin takes a day.", q:"What makes day and night?", c:['The sun turns off','Earth spins','Clouds cover the sun'], a:1, w:"The sun keeps shining. We're the ones who turn."},
  {t:'Moon jumps', i:"The moon is smaller than Earth, so its pull is weaker. On the moon, you could jump about six times higher.", q:"Why could you jump higher on the moon?", c:['Its pull is weaker','It has springs','It is made of cheese'], a:0, w:"Less gravity means a bigger, floatier jump."},
  {t:'Old sunlight', i:"Light is the fastest thing there is. But the sun is so far away that its light takes about eight minutes to reach you.", q:"The sunshine on your face left the sun about when?", c:['Just this second','Eight minutes ago','Last year'], a:1, w:"That sunbeam traveled through space for about eight minutes."}]},
 {id:'toons', name:'Cartoons', col:'#ff8fa8', l:[
  {t:'The flipbook trick', i:"Draw a ball, then draw it again a little lower, and again. Flip the pages fast, and the ball falls! Each picture is called a frame.", q:"What is a frame?", c:['One picture in a cartoon','The end of a movie','A kind of pencil'], a:0, w:"Lots of frames in a row make a moving cartoon."},
  {t:'Fast and slow', i:"If your drawings are far apart, things look fast. If they're close together, things look slow. Animators call this spacing.", q:"You want a cat to zoom. How should you draw it?", c:['Close together','Far apart','All the same'], a:1, w:"Big jumps between drawings make it zoom."},
  {t:'Squash and stretch', i:"When a cartoon ball lands, it squashes flat. When it flies, it stretches long. That makes it feel bouncy and alive.", q:"What should a squishy dumpling do when it lands?", c:['Stay the same','Squash flat','Turn into a square'], a:1, w:"Squash when it lands, stretch when it flies."}]},
 {id:'math', name:'Math magic', col:'#7fd0f0', l:[
  {t:'Times is rows', i:"Three times four just means three rows of four. Count the dots and you get twelve. Turn it sideways, and it's four rows of three. Still twelve!", q:"Which one is the same as three times four?", c:['Four times three','Three plus four','Four times four'], a:0, w:"You can flip the numbers and the answer stays the same."},
  {t:'The nines trick', i:"For nine times two, all the way up to nine times ten, the two digits in the answer add up to nine. Nine times four is thirty-six, and three plus six is nine!", q:"Which answer could be nine times five?", c:['44','45','46'], a:1, w:"Four plus five is nine, so it's forty-five."},
  {t:'Pizza pieces', i:"Cut a pizza in two equal pieces and each one is a half. Cut it in four, and each is a quarter. More pieces means smaller pieces.", q:"You're really hungry. Which slice do you want?", c:['One half','One quarter','One eighth'], a:0, w:"A half is the biggest, because the pizza was cut into the fewest pieces."}]},
 {id:'games', name:'Making games', col:'#b48cf0', l:[
  {t:'If this, then that', i:"Games run on rules, like this. If the player touches a coin, then add one point. Game makers call that an if statement.", q:"If the player touches lava, then what would a game probably do?", c:['Give a trophy','Send them back to start','Nothing, ever'], a:1, w:"If they touch lava, then start over. You just thought like a coder!"},
  {t:'The box with a name', i:"Games remember things in variables. A variable is like a box with a name on it. The box called coins might hold a five.", q:"You had 5 coins and found 2 more. What's in the coins box now?", c:['2','5','7'], a:2, w:"The game takes out the five, adds two, and puts back seven."},
  {t:'Bug hunters', i:"A bug is a mistake that makes a game act silly. The best way to fix one is to make it happen again, and write down what you did.", q:"You found a bug. What helps the most?", c:['Yell at the game','Write down the steps','Delete everything'], a:1, w:"If you can make it happen again, you can fix it."}]},
 {id:'art', name:'Art', col:'#ffcf4a', l:[
  {t:'Opposite colors pop', i:"Some colors are opposites, like red and green, or blue and orange, or yellow and purple. Put them side by side, and both look brighter.", q:"You want a yellow sun to really pop. What goes behind it?", c:['Purple','Yellow','Orange'], a:0, w:"Yellow and purple are opposites, so the sun jumps right out."},
  {t:'Warm and cool', i:"Red, orange and yellow feel warm, like fire. Blue, green and purple feel cool, like water. Colors can set the mood of a picture.", q:"Which colors would make a drawing feel chilly?", c:['Red and orange','Blue and purple','Yellow and red'], a:1, w:"Cool colors make us think of ice, water and night."},
  {t:'Near and far', i:"Things look smaller when they're far away. So draw close things big and low on the page, and far things small and higher up.", q:"How do you make a tree look far away?", c:['Draw it small','Draw it huge','Draw it upside down'], a:0, w:"Small and higher up looks far away."}]},
 {id:'nature', name:'Nature', col:'#8fd17a', l:[
  {t:'Butterfly magic', i:"A caterpillar eats and eats, then makes a hard case called a chrysalis. Inside, its body changes completely. Out comes a butterfly!", q:"What comes out of a chrysalis?", c:['A caterpillar','A butterfly','A bee'], a:1, w:"The big change is called metamorphosis."},
  {t:'Water goes round', i:"The water in your cup is really old! It goes up to the clouds, falls as rain, flows to the sea, and goes up again. Round and round.", q:"After rain falls and flows to the sea, what happens next?", c:['It disappears forever','Some goes back up to the sky','It turns into sand'], a:1, w:"The sun warms it, and it rises up to make new clouds."},
  {t:'Hide in plain sight', i:"Some animals look just like their home. A stick bug looks like a twig, so birds fly right past. That's called camouflage.", q:"Where would a bright green frog hide best?", c:['On snow','On a green leaf','On a red chair'], a:1, w:"Green on green is really hard to spot."}]},
 {id:'sound', name:'Sound and music', col:'#f29ad6', l:[
  {t:'High and low', i:"Fast wiggles make high sounds, like a mouse squeak. Slow wiggles make low sounds, like a big drum. That's called pitch.", q:"Which one wiggles the air fastest?", c:['A tiny whistle','A big drum','A tuba'], a:0, w:"Tiny whistle, fast wiggles, high sound."},
  {t:'Happy notes, sad notes', i:"Music can change a feeling. Songs that are fast and bouncy often feel happy. Slow, quiet songs often feel sad or sleepy.", q:"You're making a sleepy scene in a cartoon. What music fits?", c:['Fast and loud','Slow and quiet','A marching band'], a:1, w:"Slow and quiet tells everyone it's a sleepy moment."},
  {t:'Echo!', i:"Sound bounces off hard walls, like a ball. If the wall is far away, you hear your voice come back. That's an echo.", q:"Where would you hear the best echo?", c:['In a big empty canyon','Under a blanket','In a pile of pillows'], a:0, w:"Hard walls bounce sound. Soft things soak it up."}]}
];

// ---------- play ----------
export const JOKES = [
 ["What do you call a pile of cats?","A meow-tain!"],["Why did the cat sit on the computer?","To keep an eye on the mouse!"],["What do cats eat for breakfast?","Mice Krispies!"],
 ["Why did the cookie go to the nurse?","Because it felt crummy!"],["What do you call a dinosaur that's asleep?","A dino-snore!"],["How does the moon cut its hair?","Eclipse it!"],
 ["Why was six afraid of seven?","Because seven, eight, nine!"],["What do you call cheese that isn't yours?","Nacho cheese!"],["Why can't your nose be twelve inches long?","Because then it would be a foot!"],
 ["What did one wall say to the other?","I'll meet you at the corner!"],["What kind of tree fits in your hand?","A palm tree!"],["Why did the dumpling win the race?","It was on a roll!"],
 ["What do you get when you cross a snowman and a dog?","Frostbite!"],["Where do cows go on Friday night?","To the moo-vies!"],["Why did the sun go to school?","To get brighter!"]
];
export const RIDDLES = [
 {q:"I have hands, but I can't clap. What am I?",c:['A clock','A cat','A glove box'],a:0,w:"A clock! It has an hour hand and a minute hand."},
 {q:"The more you take, the more you leave behind. What are they?",c:['Cookies','Footsteps','Pictures'],a:1,w:"Footsteps! Every step leaves another one behind you."},
 {q:"I get wetter the more I dry. What am I?",c:['A fish','An umbrella','A towel'],a:2,w:"A towel! It soaks up water while it dries you."},
 {q:"I have keys, but I can't open a door. What am I?",c:['A piano','A map','A window'],a:0,w:"A piano! Black keys, white keys, zero doors."},
 {q:"I'm full of holes, but I still hold water. What am I?",c:['A bucket','A sponge','A straw'],a:1,w:"A sponge! All those holes are perfect for holding water."},
 {q:"What has a neck but no head?",c:['A giraffe','A bottle','A snake'],a:1,w:"A bottle! And sometimes a sweater."},
 {q:"What goes up but never comes down?",c:['A ball','A kite','Your age'],a:2,w:"Your age! Happy birthday in advance."},
 {q:"I'm light as a feather, but you can't hold me for very long. What am I?",c:['Your breath','A balloon','A leaf'],a:0,w:"Your breath! No need to test it. Just breathe."}
];
export const RATHER = [
 ["Would you rather have a tiny pet dragon, or a giant friendly cat?",['Tiny dragon','Giant cat']],["Would you rather fly, or breathe underwater?",['Fly','Breathe underwater']],
 ["Would you rather live in a treehouse, or a submarine?",['Treehouse','Submarine']],["Would you rather have a nose that glows, or hair that changes color?",['Glowing nose','Color hair']],
 ["Would you rather talk to animals, or speak every language?",['Talk to animals','Every language']],["Would you rather eat only dumplings, or only pancakes for a week?",['Dumplings','Pancakes']],
 ["Would you rather be in a cartoon, or make a cartoon?",['Be in one','Make one']],["Would you rather have rainbow snow, or rain that tastes like lemonade?",['Rainbow snow','Lemonade rain']]
];
export const RATHERSAY = ["Ooh, good pick! Tell somebody near you why you chose it.","Me too! I think. Now I can't decide!","Great choice. That would make an excellent cartoon."];
export const STORY = {
 start:"Let's make a story! You pick the pieces, and I'll tell it. Where does it happen?",
 parts:[
  [['A floating mall',"Once upon a time, there was a mall that floated in the clouds, with escalators made of rainbows."],['A squishy kingdom',"Once upon a time, there was a kingdom where every castle was soft and squishy."],['A moon school',"Once upon a time, there was a school on the moon, where every backpack floated."]],
  [['A brave kitten',"A brave kitten lived there. She wore tiny boots and was never late for lunch."],['A shy dragon',"A shy dragon lived there. Whenever he got nervous, he burped glitter."],['A dancing dumpling',"A dancing dumpling lived there. He practiced his spins every single morning."]],
  [['Everything went silent',"One day, every sound in the world went missing. No music, no giggles, not even a burp."],['The colors ran away',"One day, all the colors ran away, and everything turned gray."],['A giant sneeze',"One day, a giant sneeze blew everybody's hats into space."]],
  [['Ask for help',"Our hero couldn't fix it alone, so they asked their friends for help. Together, they worked it out before dinner. The end!"],['Invent something',"Our hero built a wild machine out of spoons and tape. It worked on the third try. The end!"],['Be kind',"Our hero found out who did it, and they were only lonely. So they invited them to stay and play. The end!"]]],
 ask:["Who's our hero?","Uh oh. What goes wrong?","How does our hero fix it?"],
 end:"I love that story! You should draw it."
};
export const NUMBER = {start:"I'm thinking of a number from one to twenty. Guess it!", up:["Higher!","Go up!"], down:["Lower!","Go down!"], win:"You found it! Nice guessing.", tip:"Here's a trick. Guess the middle, and you cut the numbers in half every time."};
export const BREATHE = {start:"Let's breathe together. Get comfy and drop your shoulders.", in:"Breathe in.", out:"And slowly out.", end:"Nice. You did that. How do you feel now?"};
