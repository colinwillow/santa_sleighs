# The diner: Mabel talks (proposal, Colin, Dec 26: "it would be more interplay, she could have some lines ... silly interplay")

Mabel has poured coffee for forty years. Nothing surprises her, nothing impresses her. She is never scared, only annoyed about the mess.
Santa: one sentence, at most two, annoyed, lying badly (docs/DIALOGUE.md). Nobody explains anything to the player.
Everything is played while he sits or fights; the player keeps control. A line is never cut off by the next one. One remark per moment, never repeated in the same visit.

| Moment | Who | Line | File |
| --- | --- | --- | --- |
| He sits down | Mabel | The usual? | mb_1 |
| | Santa | Yeah. | sv2_di_1 |
| She slides the milk down the counter, he catches it left-handed without looking | Mabel | That's number four. | mb_2 |
| | Santa | Who's counting? | sv2_di_2 |
| | Mabel | I am. | mb_3 |
| Something small taps on the window. She doesn't look up | Mabel | There's something at my window. | mb_4 |
| | Santa | Tell it you're closed. | sv2_di_3 |
| She looks. A long moment | Mabel | It's got a little hat. | mb_5 |
| The lights go out | Mabel | I paid that bill. | mb_6 |
| | Santa | It's probably a fuse. | sv2_di_4 |
| Two eyes light up in the dark | Mabel | The fuse is looking at me. | mb_7 |
| It breaks in. She ducks, slowly, with the coffee pot | Mabel | Nick. Is that one of yours? | mb_8 |
| | Santa | Never seen it before. | sv2_di_5 |
| | Mabel | It says "From Santa" on its foot. | mb_9 |
| The first hit knocks him off the stool | Mabel | It hit you. | mb_10 |
| | Santa | I noticed. | sv2_di_6 |
| Fight: her head comes up over the counter, then down again | Mabel | Not the pie case! | mb_11 |
| | Mabel | That stool was new! ... In 1971. | mb_12 |
| Quiet. She comes up, looks around, tops up his milk | Mabel | You're paying for that. | mb_13 |
| | Santa | Put it on my tab. | sv2_di_7 |
| | Mabel | Your tab has a tab. | mb_14 |

The first hit with the milk still in his hand: he keeps the milk upright. The lights come back one after the other when it is over, the last one flickers.

Built (Dec 26, `assets/diner/scene.js`): every exchange has its slot, the round's clock waits while somebody speaks (`GATES` in round.js). `audio/mb_1..14.mp3` only have to be put there. Until then an exchange with a line of hers missing is left out, his answers too, except "I noticed.".
