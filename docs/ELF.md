# THE ELF, HIS VACUUM, AND SNOW (Colin's ideas, Dec 26)
Pictures: images/feedback/push/elfvac (1_vacuum, 2_throw, 3_snowgun, 4_snowball); made by docs/vision/gen_elfvac.py. The gnomes in 3 and 4 came out looking like our elf: ours keep their own design. His name is open ("Roger or whatever").

**Colin:** "Your little elf guy could be semi-autonomous, he follows you around, but he's on his own little leash and he's got a little backpack on and he's vacuuming up spare toy parts." "Those old vacuums where the bag was flimsy, but when you turned it on, the bag would inflate." "You can grab him and throw him, at enemies but like dynamically, there will be parts of the game where you got to get up to something and you can't." "Maybe there are times where you can switch to be him, you crawl in a crawl space that you can't fit in."

## Collecting is never work
Santa never has to go back for anything. What lies near him flies into his sack by itself, like a coin. The elf gets the rest: he sees parts, runs, sucks them up, and tips them into Santa's sack when his own is full.

## The elf
1. **On a leash:** stays within about 10 m, never in the way, never needs orders. Afraid of big monsters, hides, comes back.
2. **The vacuum:** limp cloth bag on his back; motor on: it blows up like a balloon, bigger than he is, parts poke at it from inside. Too full: his feet leave the ground and Santa pulls him down by the boot.
3. **Grab and throw:** tap when beside him. The vacuum drops off by itself, like the sack; afterwards he gets it and puts it on again. Aimed like a grenade, same arc. At an enemy: he clings to its head and blinds it. At a ledge or window: he climbs in.
4. **Being him:** thrown into somewhere, the player is the elf until he comes out: crawl spaces, ducts, narrow chimneys, attics. Opens the door for Santa, lets down a ladder, throws a switch. Small, weak, quick, sees things from below.

## Snow
- **By hand** (in work): snowballs left, right, left, right like a madman; held up, one grows until it is as big as he is.
- **The snow gun** (later): milk churn on the back, hose with funnel sucks up snow from the ground, crank launcher fires it. Leaves a bare track. Built on the old snow blower (assets/weapons/snowblower.js).

## How he gets the job (Colin's idea, Dec 26; not started)
**Colin:** "Your first battle where there's a lot of enemies, a parking lot, and you kill a lot of toys, and afterwards he grumbles to himself, I gotta collect all the pieces, and then you have to go around with a vacuum, connect your bag to it, and vacuum up all the toy pieces. After that he says that was annoying, that was a lot of work. So your next thing is recruiting the elf to work with you and follow you around, so that now you don't have to manually collect all the pieces."

The chore comes ONCE, so that everybody is glad when the elf takes it over. It is the exception to "collecting is never work"; small parts flying into the sack by themselves also starts only with the elf.
1. **The lot.** First fight against many. Quiet afterwards, parts everywhere.
2. **The chore.** He looks at it all, grumbles. An old vacuum (from the trunk of a car or the garage), his sack buckled on as its dust bag: motor on, the SACK blows up like a balloon. You vacuum by hand, hold and sweep. Short: two to three minutes, and funny all the way: the hose clogs, the sack pulls him off his feet, a hand grabs back. Proposal: the parts twitch and creep together, whatever lies too long gets up again as a small patchwork toy. So there is a reason for it, and some pressure.
3. **"Never again."** Out of breath, hand on his back, milk.
4. **Hiring.** The elf is found in the factory (part 4 of the story), or sits in the diner, out of work. A short, bad job interview. Santa hangs the vacuum on him; it is bigger than he is. From now on he does it.

Place in the story: after the snowman (beat 11), before The Works. Open: which place he is hired in.

## What exists
pieces/corner/people/helper.js: an elf who trots behind Santa on the delivery round (?deliver=1&elf=1), carries a present, hides from monsters. The elf as the playable figure: ?santa=elf.

## Order, each its own small step, only on Colin's word
1. He follows everywhere and vacuums. 2. Grab and throw. 3. Being him, with one small place made for it: Walter's attic. 4. The snow gun.
