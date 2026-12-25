---
slug: draft-room
eyebrow: Brawl Stars · match prep
title: A Draft Board That Shows Its Working
summary: The public Brawl Stars tools are built for ranked players. A team preparing a best of five needs the opponent's own games against other teams, a plan for all five maps, global bans and an honest estimate, so I built that, with every suggestion split into the parts it is made of.
date: 2026-11-13
updated: 2026-12-24
metric: 25
metricLabel: games the official battle log keeps per player; Draft Room stores every sync
stats: 27 : 1 | weight of a game between two teams against a ranked game; 20 | games a map record needs before it outweighs the prior; 185 | automated tests, from the model to the report
ogImage: /og/draft-room.png
role: Design, build & analysis
stack: TypeScript, React, TanStack Start, Postgres, Brawl Stars API
ctaLabel: Ask me for a walkthrough →
---

<video controls playsinline preload="none" data-length="1:29" width="1920" height="1080" poster="/projects/draft-room/tour.jpg" aria-label="Tour of the Draft Room demo: scouting an opponent, preparing the five maps and following a match on the draft board"><source src="/projects/draft-room/tour.mp4" type="video/mp4"></video>

*A short tour of the demo, without sound. All teams and players in it are invented.*

## What the public tools miss

There are good Brawl Stars tools for players: tier lists per map, counter tables, pick assistants and draft practice for ranked. I went through all of them before I started. What none of them does is prepare a team for one opponent in the competitive format.

In the 2027 rulebook a match is a best of five sets, each a best of three games on one map. The organisers set the five maps and their order. Two hours before the match, each team hands in two global bans and its first-pick choice for every set. The higher seed has that choice in set one, after that the loser of the last set. Bans and picks run in snake order, 1-2-2-1, and both teams see them. And the match is fearless: a brawler that either team has played is gone for the rest of the match.

For that you need three things a ranked tool cannot give you. The opponent's own games against other teams. A plan for five maps at once, because a brawler you use in set one is missing in set five. And a number for the match, not only for one game.

## Where the numbers come from

The official battle log only keeps a player's last 25 games. Draft Room stores every sync, so the history of a roster keeps growing. An hourly job syncs the teams that matter first: my own team and pinned opponents every hour, opponents I am preparing against and top-tier teams every hour, everyone else every three hours. With time left in a run it reads a rotating slice of the global top 200 and keeps only their drafted games, so tier lists rest on more than the teams I track. Rosters change in the off-season, so there is a list of the reported moves for 2027, and one click updates a team before the next sync.

Not every game counts the same, and that is where my first version was wrong. It counted a pro stack in ranked three times, a scrim only twice. But ranked is a different game: random opponents, no prepared plan. Now every game is sorted by what it was. A game between two tracked teams outside the ranked queue (a scrim or an official match) counts most, a friendly against an untracked team half as much, and ranked stays a faint background, about one twenty-seventh of a team game, that only fills gaps where no team has played a brawler. The trophy ladder is out. A switch on every page shows the numbers from team games alone, and each page says how many games of which kind stand behind it. Older games fade with a half-life of three weeks.

## A 3-0 is not a 60 %

Small samples are the main danger in esports numbers. A brawler that went 3-0 on a map should not rank above one that went 120-80 there. Every win rate in Draft Room shrinks towards the level above it: a map's towards the mode's, the mode's towards the brawler's overall rate, and that towards 50 %. The prior is worth 20 games, so a map record has to be about that long before it speaks for itself.

My first version had this wrong in two ways. The prior for a map included the map's own games, so they were counted twice and small samples still looked confident. And synergy was measured against the overall average, so two strong brawlers looked like a good pair only because both were strong. Now each prior leaves out the games it is judging, and a pair is measured against what the two brawlers' own rates predict, without the games they played together.

![Map page in the demo: the layout, the five best brawlers right now and the full tier list for Hard Rock Mine](/projects/draft-room/map-page.jpg "1920x1200")

## Every suggestion shows its parts

A suggestion is a sum of named parts in win-rate points: strength on this map, how often good teams pick it, synergy with the picks already made, matchups into the enemy picks, and how much the roster plays it. In the picture below, Lou on Hard Rock Mine scores +27.6: +10.5 from the map, +8.3 next to Ruffs, +7.0 into Emz and Angelo, and small amounts from the pick rate and the roster. A coach can disagree with a part and still use the rest, which is not possible with a single score.

![Draft board in the demo: Harbor Lights picks fourth on Hard Rock Mine, the top suggestion Lou at +27.6 split into map strength, pick rate, synergy with Ruffs, matchups and comfort](/projects/draft-room/draft-board.jpg "1920x1200")

The same parts drive a practice mode. The bot does not draft what is best; it drafts what the opponent's record says they are likely to pick, so the practice is against this opponent and not against a perfect drafter.

## From one game to the match

Match prep takes the five maps in their order and combines both teams' records into the chance to win one game on each. A set is a best of three, so that becomes the chance to win two games first, p²(3−2p): 60 % per game is 65 % per set. Treating a map as a single game, as my first version did, understates every favourite. The match is then first to three sets over that order, which also says how likely sets four and five are to be played at all.

For every set it says whether to take first pick. It drafts the set both ways and compares the results. That is one simulated draft against another, too rough for a number with a decimal, so the page says "clear edge", "small edge" or "either". Because the match is fearless, it also looks across the sets: which brawlers you want on several maps, and which map to keep each of them for.

![Match prep in the demo: the map pool with both teams' records and the five sets with their chances and the first-pick call](/projects/draft-room/match-prep.jpg "1920x1200")

## On match day

One click turns the prep into a running match. The board takes over the maps, your global bans and the seed, and from then on it follows the rules on its own. You enter who won each game. The score runs along, the brawlers both teams played disappear from the next drafts, the loser of the set gets the first-pick choice, and the match chance moves with every game.

The sets still to come show the best picks that are left for them. A ring around a brawler means that it is also a top pick right now, so playing it costs you that pick later. When the match is over, one click copies the summary for the team chat and another one saves it as an official draft.

![Match mode in the demo: 1-1 after two sets against Kitsune Five, set three in the draft, with the best picks that are left for sets four and five](/projects/draft-room/match-mode.jpg "1920x1200")

## What the battle logs already hold

Draft Room rebuilds an opponent's meetings with other tracked teams from the battle logs, set by set, and says which of them looked like the real format. A match in the competitive format already holds the maps, the picks, the bans and the score of every set, so it turns into an official draft on its own.

Two things never reach a battle log: the global bans and who had first pick. The bans are suggested: brawlers that matter on that match's maps but appear in no set at all, each given to the team whose opponent plays it more. I check them against the VOD, add the first picks and save. After a few matches the prep shows which brawlers a team bans for the whole match, what it bans per mode, and how often it takes first pick after a lost set.

## What the coach gets

All of this ends in one report per opponent, as a link or a PDF. It starts with what they do against other teams: their sets and format matches, their global bans and their first-pick habit. Then one sheet for each of the maps they play most, with the brawlers they play there, the record and what to ban. A ban response shows what they pick when their main brawler is gone, and a form section compares the last two weeks with the weeks before, but only once there is enough history to compare; a team I have tracked for ten days gets no trend it cannot support. Every number says which games it comes from, and team games and ranked are never mixed without saying so.

![Scouting report in the demo: one draft sheet per map for Kitsune Five, with the bans to make, their comps and records, what they ban and what they lose to](/projects/draft-room/report-sheets.jpg "1920x1200")

## What it does not do

It reads public battle logs and the drafts I enter, nothing else. Scrims are only visible when they were played as friendly games, games on LAN may not appear at all, and a prepared strategy that a team has never played cannot show up. I have not scored the set and match chances against official results yet, so they are a guide, not a forecast. The suggestions are a starting point for the staff, not a decision. The demo uses invented teams and players; the real workspace is private and only approved staff can open it.
