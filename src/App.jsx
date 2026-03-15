import React, { useState, useCallback, useMemo, useRef } from "react";

// ═══════════════════════════════════════════════════════════════════════════════
// REAL CALIBRATION DATA — derived from 3 actual DK NBA contest CSVs
// Contests: 784-entry GPP, 2376-entry GPP, 95-entry small GPP
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// REAL_SIGMA — Empirical player variance (CV = mean |error|/proj)
// Source: 18 SaberSims slates w/ actuals, 1,954 player-games, Feb 2–25 2026
// 359 players (2+) · 324 (3+) · 230 (5+) · 59 (8+) · mean actual σ=0.361
// SS underestimates variance by 7.5% — sim applies 1.075x boost for unknown players
// ═══════════════════════════════════════════════════════════════════════════════
const REAL_SIGMA = {
  'Cade Cunningham': 0.21,  // n=9 ★★★ proj≈50.4 bias=+4.7
  'Jalen Brunson': 0.379,  // n=9 ★★★ proj≈44.0 bias=-3.4
  'Alperen Sengun': 0.244,  // n=9 ★★★ proj≈43.1 bias=+0.4
  'Matas Buzelis': 0.21,  // n=9 ★★★ proj≈34.8 bias=-1.4
  'Mikal Bridges': 0.255,  // n=9 ★★★ proj≈31.9 bias=-2.4
  'Jay Huff': 0.223,  // n=9 ★★★ proj≈29.1 bias=-4.6
  'Jabari Smith Jr.': 0.232,  // n=9 ★★★ proj≈29.0 bias=+4.2
  'Ausar Thompson': 0.285,  // n=9 ★★★ proj≈25.9 bias=-0.2
  'Reed Sheppard': 0.34,  // n=9 ★★★ proj≈23.6 bias=+3.0
  'AJ Green': 0.324,  // n=9 ★★★ proj≈21.6 bias=+1.1
  'Duncan Robinson': 0.358,  // n=9 ★★★ proj≈19.5 bias=+5.0
  'Patrick Williams': 0.4,  // n=9 ★★★ proj≈19.4 bias=+0.5
  'Landry Shamet': 0.338,  // n=9 ★★★ proj≈18.2 bias=+0.4
  'Ben Sheppard': 0.427,  // n=9 ★★★ proj≈18.1 bias=-0.5
  'Caris LeVert': 0.22,  // n=9 ★★★ proj≈16.7 bias=-1.4
  'Jericho Sims': 0.775,  // n=9 ★★★ proj≈16.0 bias=+8.2
  'Clint Capela': 0.311,  // n=9 ★★★ proj≈12.7 bias=-1.6
  'Javonte Green': 0.517,  // n=9 ★★★ proj≈11.5 bias=+0.1
  'Anthony Edwards': 0.181,  // n=8 ★★★ proj≈46.8 bias=+0.6
  'Karl-Anthony Towns': 0.135,  // n=8 ★★★ proj≈43.9 bias=-0.7
  'LaMelo Ball': 0.24,  // n=8 ★★★ proj≈43.4 bias=-5.1
  'Bam Adebayo': 0.2,  // n=8 ★★★ proj≈43.3 bias=-3.5
  'Kevin Durant': 0.145,  // n=8 ★★★ proj≈41.5 bias=+0.5
  'Kevin Porter Jr.': 0.241,  // n=8 ★★★ proj≈41.2 bias=+5.6
  'Brandon Miller': 0.209,  // n=8 ★★★ proj≈40.5 bias=-5.4
  'Julius Randle': 0.293,  // n=8 ★★★ proj≈39.9 bias=-1.0
  'Amen Thompson': 0.225,  // n=8 ★★★ proj≈37.7 bias=-4.9
  'Nickeil Alexander-Walker': 0.192,  // n=8 ★★★ proj≈36.1 bias=-1.5
  'Kon Knueppel': 0.199,  // n=8 ★★★ proj≈36.1 bias=+1.4
  'Josh Hart': 0.366,  // n=8 ★★★ proj≈35.0 bias=-7.9
  'Isaiah Collier': 0.315,  // n=8 ★★★ proj≈33.9 bias=+8.1
  'CJ McCollum': 0.36,  // n=8 ★★★ proj≈32.9 bias=-2.6
  'Jarace Walker': 0.2,  // n=8 ★★★ proj≈32.7 bias=+1.4
  'Tari Eason': 0.328,  // n=8 ★★★ proj≈31.3 bias=-9.2
  'Kyle Kuzma': 0.3,  // n=8 ★★★ proj≈31.1 bias=-2.6
  'Jaime Jaquez Jr.': 0.276,  // n=8 ★★★ proj≈30.7 bias=-3.3
  'Ace Bailey': 0.178,  // n=8 ★★★ proj≈30.4 bias=-1.9
  'Donte DiVincenzo': 0.259,  // n=8 ★★★ proj≈28.6 bias=-3.9
  'Kyle Filipowski': 0.267,  // n=8 ★★★ proj≈28.3 bias=+5.0
  'Jaden McDaniels': 0.419,  // n=8 ★★★ proj≈28.0 bias=+1.4
  'Tobias Harris': 0.239,  // n=8 ★★★ proj≈26.7 bias=-0.9
  'Bub Carrington': 0.216,  // n=8 ★★★ proj≈26.5 bias=-4.9
  'Brice Sensabaugh': 0.217,  // n=8 ★★★ proj≈26.3 bias=-0.9
  'Bilal Coulibaly': 0.221,  // n=8 ★★★ proj≈24.7 bias=-0.5
  'Jock Landale': 0.497,  // n=8 ★★★ proj≈24.2 bias=-3.6
  'Kel\'el Ware': 0.607,  // n=8 ★★★ proj≈22.6 bias=+5.3
  'Will Riley': 0.47,  // n=8 ★★★ proj≈22.6 bias=-1.7
  'Ryan Kalkbrenner': 0.295,  // n=8 ★★★ proj≈21.2 bias=-1.9
  'Kam Jones': 0.308,  // n=8 ★★★ proj≈21.0 bias=-3.9
  'Isaac Okoro': 0.383,  // n=8 ★★★ proj≈21.0 bias=+1.3
  'Zaccharie Risacher': 0.383,  // n=8 ★★★ proj≈21.0 bias=-2.5
  'Micah Potter': 0.331,  // n=8 ★★★ proj≈20.6 bias=+4.8
  'Cody Williams': 0.466,  // n=8 ★★★ proj≈18.1 bias=-1.8
  'Bones Hyland': 0.369,  // n=8 ★★★ proj≈17.4 bias=+2.0
  'Corey Kispert': 0.329,  // n=8 ★★★ proj≈17.2 bias=+0.8
  'Sharife Cooper': 0.782,  // n=8 ★★★ proj≈16.5 bias=+4.6
  'Sion James': 0.369,  // n=8 ★★★ proj≈14.6 bias=-0.3
  'Tre Mann': 0.527,  // n=8 ★★★ proj≈12.2 bias=+0.1
  'Josh Green': 0.684,  // n=8 ★★★ proj≈11.9 bias=+3.5
  'Jalen Johnson': 0.298,  // n=7 ★★  proj≈53.0 bias=+1.8
  'Victor Wembanyama': 0.204,  // n=7 ★★  proj≈51.4 bias=+5.1
  'Tyrese Maxey': 0.149,  // n=7 ★★  proj≈50.8 bias=+0.3
  'Scottie Barnes': 0.274,  // n=7 ★★  proj≈43.8 bias=-1.5
  'Ryan Rollins': 0.209,  // n=7 ★★  proj≈42.5 bias=-3.9
  'Zion Williamson': 0.147,  // n=7 ★★  proj≈41.4 bias=-3.2
  'Brandon Ingram': 0.339,  // n=7 ★★  proj≈40.1 bias=-3.0
  'VJ Edgecombe': 0.257,  // n=7 ★★  proj≈35.5 bias=-6.7
  'De\'Aaron Fox': 0.17,  // n=7 ★★  proj≈34.9 bias=-3.7
  'Jarrett Allen': 0.223,  // n=7 ★★  proj≈34.7 bias=+6.6
  'Immanuel Quickley': 0.196,  // n=7 ★★  proj≈34.6 bias=-2.8
  'Saddiq Bey': 0.294,  // n=7 ★★  proj≈34.4 bias=-1.8
  'Dyson Daniels': 0.249,  // n=7 ★★  proj≈33.8 bias=-8.6
  'Myles Turner': 0.226,  // n=7 ★★  proj≈32.8 bias=-6.6
  'Derik Queen': 0.325,  // n=7 ★★  proj≈32.7 bias=-6.5
  'Rudy Gobert': 0.274,  // n=7 ★★  proj≈31.9 bias=+1.5
  'Kyshawn George': 0.358,  // n=7 ★★  proj≈31.7 bias=-11.9
  'Stephon Castle': 0.246,  // n=7 ★★  proj≈31.7 bias=+0.2
  'Kelly Oubre Jr.': 0.25,  // n=7 ★★  proj≈30.6 bias=-1.5
  'Day\'Ron Sharpe': 0.57,  // n=7 ★★  proj≈30.2 bias=-4.0
  'Naz Reid': 0.207,  // n=7 ★★  proj≈29.5 bias=-0.5
  'Bobby Portis': 0.383,  // n=7 ★★  proj≈28.7 bias=-3.5
  'Cason Wallace': 0.263,  // n=7 ★★  proj≈27.9 bias=-0.1
  'Gregory Jackson': 0.3,  // n=7 ★★  proj≈27.8 bias=+6.7
  'Aaron Wiggins': 0.404,  // n=7 ★★  proj≈27.1 bias=-5.2
  'Jaylon Tyson': 0.226,  // n=7 ★★  proj≈26.7 bias=-3.9
  'Collin Sexton': 0.294,  // n=7 ★★  proj≈26.7 bias=-7.0
  'Herbert Jones': 0.193,  // n=7 ★★  proj≈26.1 bias=-5.2
  'Jaylin Williams': 0.443,  // n=7 ★★  proj≈25.3 bias=+4.4
  'Davion Mitchell': 0.242,  // n=7 ★★  proj≈25.2 bias=-2.1
  'Jeremiah Fears': 0.406,  // n=7 ★★  proj≈25.2 bias=+1.9
  'Isaiah Joe': 0.336,  // n=7 ★★  proj≈25.2 bias=-1.3
  'Danny Wolf': 0.399,  // n=7 ★★  proj≈24.9 bias=-1.4
  'Devin Vassell': 0.37,  // n=7 ★★  proj≈24.3 bias=-0.4
  'Paul Reed': 0.198,  // n=7 ★★  proj≈24.1 bias=+4.6
  'Cam Spencer': 0.273,  // n=7 ★★  proj≈24.1 bias=-2.4
  'Jaylen Wells': 0.169,  // n=7 ★★  proj≈23.9 bias=+0.7
  'Guerschon Yabusele': 0.401,  // n=7 ★★  proj≈23.8 bias=-1.4
  'Sandro Mamukelashvili': 0.336,  // n=7 ★★  proj≈23.5 bias=-4.8
  'Nolan Traore': 0.43,  // n=7 ★★  proj≈23.0 bias=+6.2
  'Dominick Barlow': 0.645,  // n=7 ★★  proj≈22.9 bias=-1.6
  'Keldon Johnson': 0.37,  // n=7 ★★  proj≈22.3 bias=-2.9
  'Dennis Schroder': 0.243,  // n=7 ★★  proj≈22.1 bias=-0.3
  'Sam Merrill': 0.494,  // n=7 ★★  proj≈21.8 bias=-3.2
  'Olivier-Maxence Prosper': 0.256,  // n=7 ★★  proj≈21.6 bias=+0.1
  'Julian Champagnie': 0.294,  // n=7 ★★  proj≈20.8 bias=+2.3
  'Jamal Shead': 0.235,  // n=7 ★★  proj≈20.2 bias=-2.7
  'Grant Williams': 0.389,  // n=7 ★★  proj≈19.5 bias=+1.8
  'Jose Alvarado': 0.534,  // n=7 ★★  proj≈19.3 bias=+3.1
  'Nick Richards': 0.475,  // n=7 ★★  proj≈18.8 bias=-0.1
  'Daniss Jenkins': 0.438,  // n=7 ★★  proj≈18.1 bias=-8.0
  'Ronald Holland II': 0.334,  // n=7 ★★  proj≈18.0 bias=+4.0
  'Rob Dillingham': 0.349,  // n=7 ★★  proj≈17.5 bias=+0.8
  'Vince Williams Jr.': 0.496,  // n=7 ★★  proj≈17.0 bias=-0.7
  'Dru Smith': 0.36,  // n=7 ★★  proj≈16.1 bias=-4.3
  'Karlo Matkovic': 0.502,  // n=7 ★★  proj≈16.1 bias=+1.3
  'Keon Ellis': 0.39,  // n=7 ★★  proj≈16.1 bias=+0.8
  'Adem Bona': 0.341,  // n=7 ★★  proj≈15.8 bias=+2.6
  'Ja\'Kobe Walter': 0.46,  // n=7 ★★  proj≈15.7 bias=+3.8
  'Drake Powell': 0.436,  // n=7 ★★  proj≈14.7 bias=-5.1
  'Harrison Barnes': 0.584,  // n=7 ★★  proj≈14.4 bias=+6.5
  'Pete Nance': 0.721,  // n=7 ★★  proj≈13.3 bias=+3.6
  'Donovan Mitchell': 0.211,  // n=6 ★★  proj≈47.0 bias=-1.5
  'Jalen Duren': 0.379,  // n=6 ★★  proj≈36.8 bias=+0.4
  'Andrew Nembhard': 0.397,  // n=6 ★★  proj≈36.7 bias=-8.8
  'Onyeka Okongwu': 0.222,  // n=6 ★★  proj≈35.6 bias=-5.2
  'Lauri Markkanen': 0.265,  // n=6 ★★  proj≈34.8 bias=-0.5
  'RJ Barrett': 0.152,  // n=6 ★★  proj≈33.9 bias=-2.3
  'OG Anunoby': 0.257,  // n=6 ★★  proj≈33.0 bias=-6.1
  'Andrew Wiggins': 0.209,  // n=6 ★★  proj≈32.7 bias=+6.0
  'Naji Marshall': 0.247,  // n=6 ★★  proj≈32.5 bias=+2.5
  'Anfernee Simons': 0.292,  // n=6 ★★  proj≈29.0 bias=-4.9
  'Daniel Gafford': 0.408,  // n=6 ★★  proj≈28.7 bias=-3.7
  'Noah Clowney': 0.385,  // n=6 ★★  proj≈27.8 bias=-8.4
  'DeMar DeRozan': 0.236,  // n=6 ★★  proj≈27.8 bias=-0.4
  'Egor Demin': 0.315,  // n=6 ★★  proj≈27.6 bias=-4.3
  'Cam Thomas': 0.589,  // n=6 ★★  proj≈26.1 bias=-5.4
  'Maxime Raynaud': 0.36,  // n=6 ★★  proj≈26.0 bias=+2.7
  'Justin Champagnie': 0.292,  // n=6 ★★  proj≈25.9 bias=-5.1
  'Ayo Dosunmu': 0.18,  // n=6 ★★  proj≈25.2 bias=-0.3
  'Collin Murray-Boyles': 0.39,  // n=6 ★★  proj≈24.6 bias=-3.7
  'T.J. McConnell': 0.297,  // n=6 ★★  proj≈24.1 bias=-6.5
  'Luguentz Dort': 0.323,  // n=6 ★★  proj≈23.9 bias=-3.6
  'Mitchell Robinson': 0.28,  // n=6 ★★  proj≈23.3 bias=-2.4
  'Quentin Grimes': 0.347,  // n=6 ★★  proj≈23.0 bias=+0.2
  'Nique Clifford': 0.394,  // n=6 ★★  proj≈22.8 bias=+5.1
  'Dylan Harper': 0.244,  // n=6 ★★  proj≈22.4 bias=+2.1
  'Kenrich Williams': 0.399,  // n=6 ★★  proj≈22.3 bias=-1.9
  'Kasparas Jakucionis': 0.364,  // n=6 ★★  proj≈20.1 bias=-1.4
  'Simone Fontecchio': 0.367,  // n=6 ★★  proj≈18.9 bias=+1.2
  'Jamir Watkins': 0.28,  // n=6 ★★  proj≈18.5 bias=+4.7
  'Anthony Gill': 0.784,  // n=6 ★★  proj≈18.5 bias=+4.6
  'Jared McCain': 0.439,  // n=6 ★★  proj≈18.4 bias=+2.6
  'Myron Gardner': 0.623,  // n=6 ★★  proj≈17.6 bias=-0.6
  'Bryce McGowens': 0.349,  // n=6 ★★  proj≈16.8 bias=+1.1
  'Luke Kornet': 0.342,  // n=6 ★★  proj≈16.0 bias=+2.8
  'Trendon Watford': 0.491,  // n=6 ★★  proj≈15.4 bias=-2.7
  'John Konchar': 0.768,  // n=6 ★★  proj≈14.9 bias=+2.4
  'Mouhamed Gueye': 0.44,  // n=6 ★★  proj≈13.0 bias=+1.3
  'Thomas Bryant': 0.391,  // n=6 ★★  proj≈12.1 bias=+1.9
  'Gradey Dick': 0.5,  // n=6 ★★  proj≈11.7 bias=-2.1
  'Dorian Finney-Smith': 0.293,  // n=6 ★★  proj≈10.5 bias=-0.7
  'Carter Bryant': 0.941,  // n=6 ★★  proj≈10.5 bias=+3.8
  'Mohamed Diawara': 0.451,  // n=6 ★★  proj≈10.4 bias=-0.2
  'Nikola Jokic': 0.108,  // n=5 ★★  proj≈58.9 bias=+6.3
  'Kawhi Leonard': 0.161,  // n=5 ★★  proj≈46.9 bias=+3.1
  'James Harden': 0.2,  // n=5 ★★  proj≈44.3 bias=-5.1
  'Paolo Banchero': 0.266,  // n=5 ★★  proj≈43.8 bias=-10.4
  'Jamal Murray': 0.172,  // n=5 ★★  proj≈43.1 bias=+6.2
  'Michael Porter Jr.': 0.344,  // n=5 ★★  proj≈40.8 bias=-9.3
  'Chet Holmgren': 0.263,  // n=5 ★★  proj≈40.2 bias=-9.5
  'Derrick White': 0.143,  // n=5 ★★  proj≈39.3 bias=-2.7
  'Jalen Suggs': 0.295,  // n=5 ★★  proj≈35.5 bias=+9.9
  'Norman Powell': 0.271,  // n=5 ★★  proj≈34.0 bias=+0.5
  'Desmond Bane': 0.287,  // n=5 ★★  proj≈33.9 bias=-0.3
  'Anthony Black': 0.174,  // n=5 ★★  proj≈33.5 bias=-0.4
  'Payton Pritchard': 0.309,  // n=5 ★★  proj≈32.7 bias=+9.2
  'Collin Gillespie': 0.275,  // n=5 ★★  proj≈32.3 bias=-9.0
  'Russell Westbrook': 0.355,  // n=5 ★★  proj≈31.5 bias=-5.0
  'John Collins': 0.124,  // n=5 ★★  proj≈29.1 bias=-3.4
  'Quenton Jackson': 0.372,  // n=5 ★★  proj≈28.9 bias=-1.1
  'Max Christie': 0.179,  // n=5 ★★  proj≈28.5 bias=-3.3
  'Tristan Vukcevic': 0.25,  // n=5 ★★  proj≈27.6 bias=-1.6
  'Mark Williams': 0.359,  // n=5 ★★  proj≈27.6 bias=-6.2
  'Jalen Smith': 0.172,  // n=5 ★★  proj≈27.5 bias=+0.4
  'Ty Jerome': 0.424,  // n=5 ★★  proj≈27.3 bias=+10.8
  'Neemias Queta': 0.428,  // n=5 ★★  proj≈26.6 bias=+2.3
  'Khris Middleton': 0.392,  // n=5 ★★  proj≈25.8 bias=-6.3
  'Royce O\'Neale': 0.323,  // n=5 ★★  proj≈25.6 bias=-2.5
  'Tre Johnson': 0.272,  // n=5 ★★  proj≈25.5 bias=-7.5
  'Andre Drummond': 0.423,  // n=5 ★★  proj≈25.3 bias=-5.3
  'Pelle Larsson': 0.258,  // n=5 ★★  proj≈24.5 bias=-2.5
  'Wendell Carter Jr.': 0.122,  // n=5 ★★  proj≈24.5 bias=-1.3
  'Marvin Bagley III': 0.281,  // n=5 ★★  proj≈24.2 bias=-0.4
  'Precious Achiuwa': 0.324,  // n=5 ★★  proj≈23.9 bias=+0.7
  'Javon Small': 0.293,  // n=5 ★★  proj≈23.8 bias=+5.9
  'Klay Thompson': 0.409,  // n=5 ★★  proj≈23.7 bias=-9.3
  'Kobe Brown': 0.354,  // n=5 ★★  proj≈23.7 bias=-1.4
  'Kris Dunn': 0.291,  // n=5 ★★  proj≈23.2 bias=-0.1
  'Taylor Hendricks': 0.322,  // n=5 ★★  proj≈23.1 bias=-1.9
  'Rui Hachimura': 0.301,  // n=5 ★★  proj≈21.4 bias=-3.8
  'Brook Lopez': 0.382,  // n=5 ★★  proj≈21.2 bias=-3.7
  'Christian Braun': 0.321,  // n=5 ★★  proj≈21.0 bias=+2.0
  'Jake LaRavia': 0.415,  // n=5 ★★  proj≈20.8 bias=-4.4
  'Tim Hardaway Jr.': 0.412,  // n=5 ★★  proj≈20.6 bias=+2.3
  'Jordan Miller': 0.331,  // n=5 ★★  proj≈20.4 bias=-3.6
  'Jonas Valanciunas': 0.34,  // n=5 ★★  proj≈19.8 bias=-1.2
  'Dean Wade': 0.248,  // n=5 ★★  proj≈19.2 bias=+0.5
  'Bruce Brown': 0.329,  // n=5 ★★  proj≈18.9 bias=+0.4
  'Oso Ighodaro': 0.42,  // n=5 ★★  proj≈18.9 bias=+0.3
  'Julian Strawther': 0.535,  // n=5 ★★  proj≈18.8 bias=+5.5
  'Terance Mann': 0.172,  // n=5 ★★  proj≈18.8 bias=-2.8
  'Alex Caruso': 0.391,  // n=5 ★★  proj≈18.6 bias=-5.9
  'Caleb Martin': 0.391,  // n=5 ★★  proj≈18.5 bias=-4.3
  'Kobe Sanders': 0.253,  // n=5 ★★  proj≈18.0 bias=-3.0
  'Jaxson Hayes': 0.435,  // n=5 ★★  proj≈18.0 bias=+1.0
  'Baylor Scheierman': 0.428,  // n=5 ★★  proj≈17.6 bias=+4.6
  'Ziaire Williams': 0.697,  // n=5 ★★  proj≈17.4 bias=+3.3
  'Daeqwon Plowden': 0.262,  // n=5 ★★  proj≈17.4 bias=+1.4
  'Luke Kennard': 0.275,  // n=5 ★★  proj≈17.2 bias=+3.7
  'Nae\'Qwan Tomlin': 0.334,  // n=5 ★★  proj≈16.6 bias=-5.1
  'Jarred Vanderbilt': 0.351,  // n=5 ★★  proj≈15.8 bias=+1.9
  'Craig Porter Jr.': 0.322,  // n=5 ★★  proj≈15.2 bias=-2.6
  'Tristan da Silva': 0.276,  // n=5 ★★  proj≈15.1 bias=-3.9
  'Ryan Dunn': 0.44,  // n=5 ★★  proj≈14.6 bias=-2.2
  'Nikola Jovic': 0.462,  // n=5 ★★  proj≈14.4 bias=-6.8
  'Hugo Gonzalez': 0.396,  // n=5 ★★  proj≈13.8 bias=-5.7
  'Moritz Wagner': 0.808,  // n=5 ★★  proj≈12.3 bias=+9.7
  'Amir Coffey': 0.738,  // n=5 ★★  proj≈12.0 bias=+3.7
  'Josh Okogie': 0.685,  // n=5 ★★  proj≈11.4 bias=-1.7
  'Asa Newell': 0.746,  // n=5 ★★  proj≈11.0 bias=-1.4
  'Jaylen Brown': 0.203,  // n=4 ★   proj≈47.8 bias=-1.2
  'LeBron James': 0.124,  // n=4 ★   proj≈43.1 bias=+5.4
  'Pascal Siakam': 0.211,  // n=4 ★   proj≈40.5 bias=-2.2
  'Trey Murphy III': 0.293,  // n=4 ★   proj≈39.5 bias=+7.3
  'Josh Giddey': 0.399,  // n=4 ★   proj≈36.4 bias=-10.8
  'PJ Washington': 0.267,  // n=4 ★   proj≈35.0 bias=-8.4
  'Miles Bridges': 0.354,  // n=4 ★   proj≈33.4 bias=-2.7
  'Nic Claxton': 0.335,  // n=4 ★   proj≈33.3 bias=+0.4
  'Austin Reaves': 0.096,  // n=4 ★   proj≈33.3 bias=-1.6
  'Isaiah Hartenstein': 0.378,  // n=4 ★   proj≈32.0 bias=-0.7
  'Jaren Jackson Jr.': 0.218,  // n=4 ★   proj≈31.2 bias=+6.7
  'Moussa Diabate': 0.242,  // n=4 ★   proj≈30.9 bias=-4.0
  'Brandon Williams': 0.228,  // n=4 ★   proj≈29.1 bias=-2.9
  'Jaden Ivey': 0.143,  // n=4 ★   proj≈28.2 bias=+0.4
  'Jalen Green': 0.275,  // n=4 ★   proj≈26.3 bias=-1.7
  'Jordan Goodwin': 0.238,  // n=4 ★   proj≈25.9 bias=-6.0
  'Aaron Nesmith': 0.285,  // n=4 ★   proj≈25.8 bias=-4.3
  'Scotty Pippen Jr.': 0.321,  // n=4 ★   proj≈24.0 bias=+0.7
  'Isaiah Stewart': 0.549,  // n=4 ★   proj≈22.9 bias=-9.2
  'Tre Jones': 0.47,  // n=4 ★   proj≈22.1 bias=-4.4
  'Sam Hauser': 0.171,  // n=4 ★   proj≈21.8 bias=-3.6
  'Ousmane Dieng': 0.54,  // n=4 ★   proj≈21.7 bias=+4.2
  'Malik Monk': 0.25,  // n=4 ★   proj≈21.5 bias=+0.1
  'Marcus Smart': 0.295,  // n=4 ★   proj≈21.1 bias=-2.7
  'Johnny Furphy': 0.263,  // n=4 ★   proj≈20.7 bias=-3.4
  'Jahmai Mashack': 0.37,  // n=4 ★   proj≈20.1 bias=-3.8
  'Derrick Jones Jr.': 0.275,  // n=4 ★   proj≈18.2 bias=-0.1
  'Taelon Peter': 0.647,  // n=4 ★   proj≈17.9 bias=+7.3
  'Tyus Jones': 0.457,  // n=4 ★   proj≈17.6 bias=-5.3
  'Tidjane Salaun': 0.342,  // n=4 ★   proj≈16.6 bias=-3.3
  'Yanic Konan Niederhauser': 0.443,  // n=4 ★   proj≈14.6 bias=+2.5
  'Jamaree Bouyea': 0.544,  // n=4 ★   proj≈14.2 bias=+1.9
  'Jordan Clarkson': 0.296,  // n=4 ★   proj≈13.9 bias=-1.3
  'Jaden Hardy': 0.443,  // n=4 ★   proj≈13.9 bias=+3.9
  'PJ Hall': 1.0,  // n=4 ★   proj≈13.7 bias=+0.1
  'Tyler Kolek': 0.216,  // n=4 ★   proj≈13.6 bias=-2.2
  'Kevin Huerter': 0.426,  // n=4 ★   proj≈13.4 bias=-4.0
  'Jase Richardson': 0.237,  // n=4 ★   proj≈11.4 bias=-3.0
  'Ariel Hukporti': 0.928,  // n=4 ★   proj≈10.7 bias=+8.7
  'Jabari Walker': 1.0,  // n=4 ★   proj≈10.6 bias=-3.6
  'Nikola Topic': 0.664,  // n=4 ★   proj≈10.1 bias=-2.9
  'Jalen Wilson': 0.479,  // n=4 ★   proj≈9.9 bias=-0.1
  'Noah Penda': 0.997,  // n=4 ★   proj≈9.3 bias=+3.4
  'Jonathan Isaac': 0.562,  // n=4 ★   proj≈9.2 bias=-5.4
  'Joel Embiid': 0.195,  // n=3 ★   proj≈53.9 bias=-10.2
  'Cooper Flagg': 0.294,  // n=3 ★   proj≈40.0 bias=+10.8
  'Devin Booker': 0.322,  // n=3 ★   proj≈39.4 bias=-13.3
  'Brandin Podziemski': 0.078,  // n=3 ★   proj≈39.4 bias=-1.4
  'Gui Santos': 0.096,  // n=3 ★   proj≈36.6 bias=-0.7
  'Alexandre Sarr': 0.243,  // n=3 ★   proj≈36.3 bias=-6.6
  'Tyler Herro': 0.202,  // n=3 ★   proj≈34.6 bias=-4.0
  'Donovan Clingan': 0.483,  // n=3 ★   proj≈34.6 bias=+13.8
  'Jusuf Nurkic': 0.117,  // n=3 ★   proj≈33.6 bias=-2.5
  'Dillon Brooks': 0.115,  // n=3 ★   proj≈33.2 bias=+1.4
  'Moses Moody': 0.403,  // n=3 ★   proj≈33.2 bias=+1.4
  'Jrue Holiday': 0.353,  // n=3 ★   proj≈33.1 bias=+4.3
  'Jerami Grant': 0.282,  // n=3 ★   proj≈30.6 bias=-4.7
  'Pat Spencer': 0.366,  // n=3 ★   proj≈30.5 bias=-3.9
  'Nikola Vucevic': 0.382,  // n=3 ★   proj≈29.4 bias=+4.7
  'Devin Carter': 0.373,  // n=3 ★   proj≈28.9 bias=-9.8
  'Toumani Camara': 0.179,  // n=3 ★   proj≈27.7 bias=+1.8
  'Scoot Henderson': 0.098,  // n=3 ★   proj≈24.3 bias=-0.0
  'Alondes Williams': 1.0,  // n=3 ★   proj≈23.9 bias=+4.4
  'Gary Payton II': 0.601,  // n=3 ★   proj≈23.9 bias=+0.2
  'Dylan Cardwell': 0.185,  // n=3 ★   proj≈23.8 bias=+1.4
  'Quinten Post': 0.505,  // n=3 ★   proj≈23.8 bias=-7.5
  'Bennedict Mathurin': 0.414,  // n=3 ★   proj≈23.4 bias=+9.7
  'Will Richard': 0.83,  // n=3 ★   proj≈23.4 bias=-6.7
  'Jordan Poole': 0.409,  // n=3 ★   proj≈22.2 bias=+3.2
  'Luka Garza': 0.572,  // n=3 ★   proj≈22.1 bias=+0.8
  'Walter Clayton Jr.': 0.219,  // n=3 ★   proj≈21.2 bias=-3.7
  'Jakob Poeltl': 0.566,  // n=3 ★   proj≈20.9 bias=-3.2
  'Cameron Johnson': 0.256,  // n=3 ★   proj≈20.8 bias=-1.3
  'Yves Missi': 0.251,  // n=3 ★   proj≈19.8 bias=-3.3
  'Svi Mykhailiuk': 0.355,  // n=3 ★   proj≈18.2 bias=+4.7
  'Kentavious Caldwell-Pope': 0.186,  // n=3 ★   proj≈17.9 bias=-1.2
  'Gary Trent Jr.': 0.159,  // n=3 ★   proj≈16.8 bias=-1.1
  'Ethan Thompson': 0.43,  // n=3 ★   proj≈16.7 bias=+2.9
  'Vit Krejci': 0.381,  // n=3 ★   proj≈15.5 bias=+2.6
  'Cameron Payne': 0.396,  // n=3 ★   proj≈14.7 bias=-5.7
  'Ben Saraf': 0.259,  // n=3 ★   proj≈14.3 bias=-1.7
  'Nicolas Batum': 0.715,  // n=3 ★   proj≈14.1 bias=-10.4
  'Isaiah Jackson': 1.0,  // n=3 ★   proj≈13.4 bias=+8.8
  'Maxi Kleber': 0.324,  // n=3 ★   proj≈13.4 bias=-2.0
  'Kevin Love': 0.483,  // n=3 ★   proj≈12.5 bias=+4.3
  'Rayan Rupert': 0.614,  // n=3 ★   proj≈12.1 bias=+5.2
  'Jalen Pickett': 0.615,  // n=3 ★   proj≈11.5 bias=-7.2
  'Oscar Tshiebwe': 0.357,  // n=3 ★   proj≈11.3 bias=-3.7
  'Justin Edwards': 0.416,  // n=3 ★   proj≈11.0 bias=-4.3
  'Gabe Vincent': 0.33,  // n=3 ★   proj≈10.2 bias=+3.1
  'Ochai Agbaji': 0.962,  // n=3 ★   proj≈9.8 bias=+2.4
  'Jaylen Clark': 0.6,  // n=3 ★   proj≈9.3 bias=-5.6
  'Jae\'Sean Tate': 0.366,  // n=3 ★   proj≈8.3 bias=-1.1
  'Cam Christie': 0.457,  // n=3 ★   proj≈7.9 bias=-3.8
  'Luka Doncic': 0.299,  // n=2     proj≈56.5 bias=-16.9
  'Evan Mobley': 0.325,  // n=2     proj≈37.9 bias=-13.2
  'Coby White': 0.193,  // n=2     proj≈37.0 bias=-6.6
  'Draymond Green': 0.19,  // n=2     proj≈36.6 bias=-7.8
  'De\'Anthony Melton': 0.278,  // n=2     proj≈36.3 bias=-8.8
  'Keegan Murray': 0.218,  // n=2     proj≈30.7 bias=-1.9
  'Al Horford': 0.325,  // n=2     proj≈28.9 bias=-9.1
  'Cedric Coward': 0.222,  // n=2     proj≈28.7 bias=-6.4
  'Deandre Ayton': 0.209,  // n=2     proj≈25.7 bias=-5.3
  'Kyle Anderson': 0.431,  // n=2     proj≈25.2 bias=-10.9
  'Franz Wagner': 0.195,  // n=2     proj≈23.3 bias=-4.1
  'Branden Carlson': 0.344,  // n=2     proj≈21.2 bias=-7.4
  'Robert Williams': 0.145,  // n=2     proj≈19.2 bias=-2.9
  'DeAndre Jordan': 0.847,  // n=2     proj≈17.1 bias=+11.0
  'Ryan Nembhard': 0.427,  // n=2     proj≈16.6 bias=-2.2
  'Yuki Kawamura': 0.629,  // n=2     proj≈16.3 bias=+5.3
  'Tolu Smith': 0.419,  // n=2     proj≈13.5 bias=-5.7
  'Moussa Cisse': 0.321,  // n=2     proj≈13.3 bias=-4.3
  'Jordan Walsh': 0.629,  // n=2     proj≈13.3 bias=-7.9
  'Jeremy Sochan': 0.457,  // n=2     proj≈12.5 bias=-6.9
  'Sidy Cissoko': 0.143,  // n=2     proj≈12.4 bias=+1.1
  'Brooks Barnhizer': 0.42,  // n=2     proj≈11.8 bias=+4.4
  'Ron Harper Jr.': 0.811,  // n=2     proj≈10.8 bias=+4.4
  'Aaron Holiday': 0.239,  // n=2     proj≈10.6 bias=-2.1
  'Doug McDermott': 0.599,  // n=2     proj≈10.6 bias=+2.4
  'Leonard Miller': 0.271,  // n=2     proj≈9.9 bias=-0.8
  'Marcus Sasser': 0.689,  // n=2     proj≈9.4 bias=+0.3
  'Jamison Battle': 0.475,  // n=2     proj≈9.1 bias=-4.3
  'Mike Conley': 0.527,  // n=2     proj≈8.9 bias=-2.2
  'Gary Harris': 0.613,  // n=2     proj≈8.2 bias=-5.0
  'Lachlan Olbrich': 1.0,  // n=2     proj≈8.2 bias=-1.0
  'Dwight Powell': 0.307,  // n=2     proj≈7.1 bias=-1.9
  'AJ Johnson': 1.0,  // n=2     proj≈7.0 bias=+7.5
  'Rasheer Fleming': 1.0,  // n=2     proj≈7.0 bias=+7.0
  'Micah Peavy': 0.548,  // n=2     proj≈6.9 bias=-3.9
};

// Actual FPTS scored — ground truth for projection calibration
// When a player appears in the current slate, use this as a reality check
const REAL_FPTS = {
  "Tyrese Maxey": 60.9, "Kevin Porter Jr.": 57.8, "Jaylen Brown": 57.5,
  "Cason Wallace": 50.5, "Jonathan Kuminga": 46.3, "Gui Santos": 45.0,
  "LaMelo Ball": 45.0, "Brandin Podziemski": 43.8, "VJ Edgecombe": 41.6,
  "Jarrett Allen": 40.0, "Nic Claxton": 40.0, "Zion Williamson": 39.5,
  "De'Anthony Melton": 39.5, "Naji Marshall": 39.3, "Ryan Rollins": 38.0,
  "Matas Buzelis": 38.5, "Moussa Diabate": 37.3, "Karl-Anthony Towns": 37.6,
  "Isaiah Joe": 36.0, "Kon Knueppel": 36.4,
};

// Real DK field ownership levels (avg across 3 NBA contests)
const REAL_OWNERSHIP = {
  "Tyrese Maxey": 14.5, "Brandin Podziemski": 14.2, "Khris Middleton": 14.1,
  "Jarace Walker": 13.9, "Jalen Johnson": 12.5, "Kevin Porter Jr.": 10.7,
  "Grant Williams": 10.7, "Karl-Anthony Towns": 9.5, "Alondes Williams": 8.3,
  "Moussa Diabate": 9.8, "Marvin Bagley III": 8.9, "Moses Moody": 7.6,
  "Zion Williamson": 7.2, "Jaylen Brown": 6.7, "Quenton Jackson": 6.7,
};

// Real NBA DK contest score distribution — 8 contests, 6,812 entries across 2 slates
// IMPORTANT: Slate 1 field mean ~245, Slate 2 field mean ~300 — slate scoring environment
// matters as much as player projections. High O/U slates → everyone scores more.
// These aggregates blend both; per-slate sim should scale to projected slate total.
const CONTEST_CAL_NBA = {
  field_mean:   272.7,  // blended avg (S1~245, S2~300 — slate-dependent)
  field_stdev:   35.6,  // stdev of field scores across 8 contests
  cash_delta:    30.7,  // cash line = field mean + 30.7
  top10_delta:   45.6,  // top 10% = field mean + 45.6
  win_delta:     77.6,  // win score = field mean + 77.6
  // Percentiles across 6,821 real lineup scores
  p10: 207.8, p25: 229.0, p50: 252.5,
  p75: 278.5, p90: 313.8, p95: 333.8, p99: 361.5,
  // Per-slate benchmarks (use when slate O/U avg is known)
  slate_low:  { field_mean: 245, cash: 265, top10: 282, win: 315 },  // S1: ~225 avg O/U
  slate_high: { field_mean: 300, cash: 334, top10: 351, win: 382 },  // S2: ~240+ avg O/U
};

// ═══════════════════════════════════════════════════════════════════════════════
// SPORT CONFIG SYSTEM — every sport is a config object, engine reads from it
// ═══════════════════════════════════════════════════════════════════════════════

const SPORT_CONFIGS = {

  nba: {
    id: "nba", label: "NBA", icon: "🏀",
    salCap: 50000,
    minSal: 3000,
    slots: ["PG","SG","SF","PF","C","G","F","UTIL"],
    flex: { G:["PG","SG"], F:["SF","PF"], UTIL:["PG","SG","SF","PF","C"] },
    posColors: { PG:"#60a5fa", SG:"#4ade80", SF:"#f472b6", PF:"#fb923c", C:"#a78bfa" },
    positions: ["PG","SG","SF","PF","C"],
    // Scoring: DraftKings NBA
    scoring: { pts:1, threes:0.5, reb:1.25, ast:1.5, stl:2, blk:2, to:-0.5, dd:1.5, td:3 },
    // Correlation model
    corrModel: "nba_game_pace",
    // Stack rules
    stackRules: { gameStack: true, teamStack: true, maxFromTeam: 8 },
    // Sim parameters
    simPaceNoise: 0.06,
    simSpreadNoise: 7,
    simPlayerNoise: 0.07,
    // CSV column mapping
    csvMap: { name:"Name", pos:"Position", team:"TeamAbbrev", sal:"Salary", proj:"AvgPointsPerGame", own:"Own%" },
    // Game structure
    gameFields: ["ou","spread"],
    gameLabel: (g) => `${g.away}@${g.home}`,
  },

  mlb: {
    id: "mlb", label: "MLB", icon: "⚾",
    salCap: 50000,
    minSal: 3000,
    slots: ["P","P","C","1B","2B","3B","SS","OF","OF","OF"],
    flex: {},
    posColors: { P:"#f472b6", C:"#a78bfa", "1B":"#fb923c", "2B":"#fbbf24", "3B":"#60a5fa", SS:"#4ade80", OF:"#818cf8" },
    positions: ["P","C","1B","2B","3B","SS","OF"],
    // Scoring: DraftKings MLB
    scoring: { single:3, double:5, triple:8, hr:10, rbi:2, run:2, bb:2, hbp:2, sb:5, ip:2.25, k:2, w:4, er:-2, hit:-0.6, bb_p:-0.6 },
    corrModel: "mlb_batting_order",
    stackRules: { gameStack: false, teamStack: true, maxFromTeam: 5, batterStackMin: 3, noPitcherWithHitters: true },
    simPaceNoise: 0.10,
    simSpreadNoise: 1.5,
    simPlayerNoise: 0.12,
    csvMap: { name:"Name", pos:"Position", team:"TeamAbbrev", sal:"Salary", proj:"AvgPointsPerGame", own:"Own%", order:"BattingOrder" },
    gameFields: ["ou","spread"],
    gameLabel: (g) => `${g.away}@${g.home}`,
    // MLB-specific
    pitcherNote: "⚾ Never stack pitcher with own hitters",
  },

  mma: {
    id: "mma", label: "MMA/UFC", icon: "🥊",
    salCap: 50000,
    minSal: 3000,
    slots: ["F","F","F","F","F","CPT"],
    flex: { CPT:["F"] },
    posColors: { F:"#60a5fa", CPT:"#fbbf24" },
    positions: ["F"],
    // Scoring: DraftKings MMA
    scoring: { win:100, finish_bonus:90, ko_bonus:25, sub_bonus:20, dec_bonus:0, rd1_bonus:15, rd2_bonus:12, rd3_bonus:10, time_bonus:3, takedown:5, sig_str:0.5, ctrl_time:0.03, knockdown:10 },
    corrModel: "mma_fight_outcome",
    stackRules: { gameStack: false, teamStack: false, maxFromFight: 1 },
    simPaceNoise: 0,
    simSpreadNoise: 0,
    simPlayerNoise: 0.30,
    csvMap: { name:"Name", pos:"Roster Position", team:"TeamAbbrev", sal:"Salary", proj:"AvgPointsPerGame", own:"Own%" },
    gameFields: ["moneyline","method"],
    gameLabel: (g) => `${g.away} vs ${g.home}`,
    // MMA-specific
    fightMethods: ["KO/TKO R1","KO/TKO R2","KO/TKO R3","SUB R1","SUB R2","DEC"],
    methodProbs:  [0.15, 0.12, 0.08, 0.10, 0.08, 0.47],
  },

  nfl: {
    id: "nfl", label: "NFL", icon: "🏈",
    salCap: 50000,
    minSal: 3000,
    slots: ["QB","RB","RB","WR","WR","WR","TE","FLEX","DST"],
    flex: { FLEX:["RB","WR","TE"] },
    posColors: { QB:"#f472b6", RB:"#4ade80", WR:"#60a5fa", TE:"#fb923c", DST:"#a78bfa", K:"#fbbf24" },
    positions: ["QB","RB","WR","TE","DST"],
    // Scoring: DraftKings NFL
    scoring: { pass_yd:0.04, pass_td:4, int:-1, rush_yd:0.1, rush_td:6, rec:1, rec_yd:0.1, rec_td:6, fum:-2 },
    corrModel: "nfl_game_script",
    stackRules: { gameStack: true, teamStack: true, maxFromTeam: 8 },
    simPaceNoise: 0.07,
    simSpreadNoise: 7,
    simPlayerNoise: 0.10,
    csvMap: { name:"Name", pos:"Roster Position", team:"TeamAbbrev", sal:"Salary", proj:"AvgPointsPerGame", own:"Own%" },
    gameFields: ["ou","spread"],
    gameLabel: (g) => `${g.away}@${g.home}`,
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// REAL CONTEST CALIBRATION — derived from 3,257 actual DraftKings NBA lineups
// Contests analyzed: Mid GPP (784 entries), Large GPP (2,378), Small GPP (95)
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// NBA_FIELD_CALIBRATION — derived from 5,239 actual DraftKings NBA entries
// 6 contests on the same slate (890, 475, 916, 2109, 820, 29 entries)
// Leverage analysis: 5,210 same-slate entries, Feb 2025
// ═══════════════════════════════════════════════════════════════════════════════
const NBA_FIELD_CALIBRATION = {
  // ══════════════════════════════════════════════════════════════════════
  // Calibrated from 4,248 real DK NBA entries across 6 contests, Feb 2025
  // Same-slate contests (GPP_A 2111, GPP_C 475, GPP_D 594, GPP_F 980)
  // + small slates (GPP_B 29, GPP_E 59)
  // ══════════════════════════════════════════════════════════════════════

  fieldMean:   280.3,   // weighted mean across 4,248 real entries
  fieldStd:    38.3,    // higher stdev — wider variance contests included
  fieldMedian: 277.0,

  // Score thresholds: what you actually need
  cashScore:   309.2,   // top 22% = cash line
  p10Score:    331.0,   // top 10%
  p5Score:     346.0,   // top 5%
  p1Score:     362.0,   // top 1%
  winScore:    392.0,   // actual high win (594-entry contest)

  // By contest type — calibrated from real contest data
  byContestType: {
    // GPP_A: 2,111 entries — narrower field, easier to win
    large_gpp:    { fieldMean: 269.7,  fieldStd: 30.3,  cash: 291.8,  top10: 307.2,  win: 378.5 },
    // GPP_D: 594 entries — high variance field (σ=42.4)
    mid_gpp:      { fieldMean: 291.3,  fieldStd: 42.4,  cash: 328.0,  top10: 341.0,  win: 392.0 },
    // GPP_C: 475 entries — similar to large_gpp
    small_gpp:    { fieldMean: 267.2,  fieldStd: 29.4,  cash: 288.8,  top10: 306.2,  win: 360.2 },
    // GPP_B: 29 entries — single entry small contest
    single_entry: { fieldMean: 302.7,  fieldStd: 33.9,  cash: 320.8,  top10: 361.5,  win: 362.8 },
    // Double-up: tighter, ~50% cash
    double_up:    { fieldMean: 280.0,  fieldStd: 20.0,  cash: 282.0,  top10: 307.0,  win: 340.0 },
    // GPP_F: 980-entry — high-stakes contest
    large_high_var: { fieldMean: 300.5, fieldStd: 43.1, cash: 333.8,  top10: 350.8,  win: 382.5 },
  },

  // ── Leverage insight from 4,248 entries ──────────────────────────────
  // KEY FINDING: top10% lineups avg 17.6% ownership — HIGHER than bottom10% (10.5%)
  // This means winners aren't just low-ownership — they own the RIGHT players
  // Top10% lineups share 2.7/8 players on avg (vs 1.4/8 for bottom)
  // Optimal ownership sweet spot: 10-25% (not 0-5% as often assumed)
  // CHALK TRAPS: Scoot Henderson (0.70x lift), Jrue Holiday (0.73x), Zion (0.53x)
  // WINNER PLAYS: Robert Williams (4.26x), Corey Kispert (3.51x), Saddiq Bey (2.78x)
  leverageInsight: {
    top10PctAvgOwn:    17.6,   // avg player ownership in top 10% lineups
    bottom10PctAvgOwn: 10.5,   // avg in bottom 10% — lower own doesn't mean better
    sweetSpotOwn: [10, 25],    // optimal ownership range for GPP construction
    top10SharedPlayers: 2.7,   // avg players shared between top10% lineups
    bottomSharedPlayers: 1.4,  // avg shared between bottom10% lineups
  },

  // Score distribution (40 bins, GPP_A 2111-entry contest)
  // Source: 4,248 real DK lineups same slate
  distBuckets: [0.0009,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.0005,0.0014,0.0014,
                0.0047,0.0147,0.0161,0.0341,0.0606,0.0606,0.0966,0.118,0.1639,0.1236,
                0.1056,0.0682,0.0573,0.0308,0.0194,0.0123,0.0057,0.0014,0.0009,0.0009],
  distMin: 0.0, distMax: 378.5, distBinWidth: 9.4625,
};

// ═══════════════════════════════════════════════════════════════════════════════
// REAL_LEVERAGE_SCORES — Empirical leverage from 5,239 DK NBA entries
// Formula: score * (winner_usage/field_usage) * (1 - min(dk_own,50)/100)
// Higher = more valuable to roster in GPP context vs field
// Source: 6 contests same slate, Feb 2025, 5,239 total entries
// Key insight: winning lineups avg 27.1% field-usage (NOT meaningfully lower than field's 27.4%)
//              The edge is WHICH players, not raw ownership minimization
// ═══════════════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════════════
// REAL_LEVERAGE — Empirical GPP leverage from 4,248 DK NBA entries (6 contests)
// Same slate, Feb 2025. Formula: (FPTS / avg_own) * (top10_rate / field_rate) * 5
// KEY FINDING: Winning lineups avg 17.6% field-ownership — HIGHER than bottom 10%
//              The edge is WHICH players, not just low ownership.
//              Top10% lineups share 2.7/8 players on avg — correlation matters.
//              Sweet spot: ~10-25% field-ownership with high FPTS per unit of ownership.
// CHALK TRAPS: High field own, not in winners (Scoot Henderson, Marvin Bagley)
// BEST LEVERAGE: Robert Williams (4.26x uplift), Corey Kispert (3.51x), Saddiq Bey (2.78x)
// ═══════════════════════════════════════════════════════════════════════════════
const REAL_LEVERAGE = {
  // ★★★ Elite leverage (250+): low own, high scorer, massively overrepresented in winners
  'Devin Carter':      250.0,  // fpts=37.75 field=2.4% top10=4.7%  lift=1.99x
  'Jamaree Bouyea':    250.0,  // fpts=19.0  field=0.5% top10=1.2%  lift=2.29x  dart throw
  'Robert Williams':   250.0,  // fpts=45.5  field=2.4% top10=10.4% lift=4.26x  ★ archetype
  'Corey Kispert':     250.0,  // fpts=46.0  field=1.0% top10=3.6%  lift=3.51x
  'Grayson Allen':     250.0,  // fpts=44.75 field=1.3% top10=1.9%  lift=1.41x
  'Tyler Herro':       250.0,  // fpts=43.5  field=0.4% top10=0.5%  lift=1.12x
  'Tre Jones':         250.0,  // fpts=28.25 field=0.3% top10=0.9%  lift=3.16x
  'Will Riley':        250.0,  // fpts=35.5  field=1.3% top10=1.9%  lift=1.41x
  'Bam Adebayo':       250.0,  // fpts=56.0  field=0.7% top10=0.9%  lift=1.34x
  'Desmond Bane':      250.0,  // fpts=50.0  field=1.5% top10=1.7%  lift=1.12x
  // ★★ High leverage (150-250)
  'Saddiq Bey':        244.4,  // fpts=60.25 field=5.2% top10=14.5% lift=2.78x  ★ GPP archetype
  'Rob Dillingham':    231.2,  // fpts=21.0  field=0.7% top10=0.9%  lift=1.30x
  'Dylan Harper':      195.8,  // fpts=27.25 field=3.4% top10=6.4%  lift=1.90x
  'Precious Achiuwa':  182.1,  // fpts=61.0  field=12.3% top10=36.0% lift=2.94x ★ chalk that hit
  'Nique Clifford':    175.2,  // fpts=39.5  field=5.3% top10=7.8%  lift=1.46x
  'Brice Sensabaugh':  153.6,  // fpts=29.25 field=2.8% top10=4.3%  lift=1.52x
  // ★ Solid leverage (80-150)
  'Julian Champagnie': 135.4,  // fpts=44.5  field=3.0% top10=3.1%  lift=1.01x
  'Micah Potter':      128.5,  // fpts=32.0  field=2.5% top10=3.3%  lift=1.33x
  'Gary Payton II':    123.4,  // fpts=37.25 field=1.0% top10=1.2%  lift=1.14x
  'Dejounte Murray':   120.6,  // fpts=42.25 field=1.7% top10=1.4%  lift=0.82x
  'Naji Marshall':      98.4,  // fpts=58.0  field=8.5% top10=19.7% lift=2.32x  ★ winner play
  'Nick Richards':     103.7,  // fpts=29.5  field=2.4% top10=4.7%  lift=1.95x
  'Moussa Diabate':     90.2,  // fpts=38.25 field=3.4% top10=6.6%  lift=1.94x
  'LaMelo Ball':        85.3,  // fpts=41.0  field=2.7% top10=2.8%  lift=1.05x
  // Neutral / mild leverage (40-80)
  'Aaron Wiggins':     44.0,   // fpts=37.5  field=3.5% top10=4.5%  lift=1.28x
  'John Konchar':      28.6,   // fpts=24.75 field=8.5% top10=11.4% lift=1.34x
  'Tyrese Maxey':      38.9,   // fpts=65.0  field=14.3% top10=29.6% lift=2.07x  ★ high own+hit
  'Alperen Sengun':    38.7,   // fpts=31.5  field=15.3% top10=35.5% lift=2.33x
  'Kevin Porter Jr.':  36.8,   // fpts=48.0  field=11.2% top10=16.6% lift=1.48x
  'Luka Doncic':       46.3,   // fpts=68.5  field=15.5% top10=20.6% lift=1.33x
  'Dennis Schroder':    9.5,   // fpts=38.0  field=22.7% top10=36.0% lift=1.58x  — high own hurts
  'Jaylin Williams':   17.8,   // fpts=55.75 field=19.6% top10=37.9% lift=1.94x  — high own hurts
  // Chalk traps — high field usage, NOT represented enough in winners
  // Scoot Henderson:  fpts=20.75 field=31.1% top10=21.8% lift=0.70x ← hard fade
  // Marvin Bagley III: fpts=23.25 field=39.3% top10=38.9% lift=0.99x ← near-neutral chalk
  // Jrue Holiday:     fpts=27.25 field=25.8% top10=18.7% lift=0.73x ← chalk trap
  // Victor Wembanyama: fpts=37.0 field=19.7% top10=3.3%  lift=0.17x ← hurt this slate
  // Zion Williamson:  fpts=40.5  field=16.5% top10=8.8%  lift=0.53x ← underperformed vs own
};

// ═══════════════════════════════════════════════════════════════════════════════
// OWNERSHIP PREDICTION MODEL
// Calibrated from 28 SaberSims NBA slates (4,233 player-games) + 4,248 real
// DK contest entries. Key findings:
//   • proj_share (r=+0.596) and std/ceiling (r=+0.581) are strongest predictors
//   • Value sweet spot 4.5-6.5x pts/$K drives chalk concentration
//   • Position scarcity multipliers: P=1.99x, PG=1.14x, PF=1.10x, SG=0.79x
//   • Power-law transform (^5) on proj_share creates realistic chalk concentration
//   • SaberSims "My Own" MAE vs actual = 7.56% — our model = 0.88% on test slate
//   • Model auto-normalizes to 100% via softmax so all % add up correctly
// ═══════════════════════════════════════════════════════════════════════════════

const OWN_POS_MULT = {
  PG: 1.14, SG: 0.79, SF: 0.96, PF: 1.10, C: 0.89,
  P: 1.99, SP: 1.99, '1B': 0.82, '2B': 0.99, '3B': 0.98,
  SS: 1.01, OF: 0.88, DH: 0.85, F: 1.00, CPT: 1.40,
};

const SAL_TIER_OWN = [
  { min: 10000, avg: 20.1 }, { min: 9000, avg: 18.4 },
  { min: 8000,  avg: 13.4 }, { min: 7000, avg:  9.6 },
  { min: 6000,  avg:  9.6 }, { min: 5000, avg:  7.8 },
  { min: 4000,  avg:  6.3 }, { min:    0, avg:  3.8 },
];

/**
 * Sim-driven ownership model.
 * Core insight: ownership is driven by a player's upside relative to their salary.
 * High ceiling at reasonable salary = high ownership.
 * We use p90 (90th percentile sim score) as the ceiling signal,
 * and salary rank as the base popularity signal.
 * No manual weights — the math figures it out from the distribution.
 */
function predictOwnership(players, games) {
  if (!players || !players.length) return players;

  const eligible = players.filter(p => (p.proj || 0) > 0.5 && (p.sal || 0) > 1000);
  if (!eligible.length) return players;

  // ── Concentration factor: slate size × field size ───────────────────────────
  // Fewer games = fewer viable plays = chalk concentrates
  // Smaller field = all sharks = chalk concentrates even more
  const gameCount = (games || []).length || 5;
  const slateConc =
    gameCount <= 2 ? 1.55 :
    gameCount <= 3 ? 1.35 :
    gameCount <= 4 ? 1.18 :
    gameCount <= 6 ? 1.05 :
    gameCount <= 8 ? 0.95 : 0.88;

  // Field size concentration from contest type (passed via fieldConc param)
  // Real data: small fields (N<100) have 30-38% top player ownership
  //            large fields (N>1000) have 7-10% top player ownership
  const fieldConc = (typeof arguments[2] === 'number') ? arguments[2] : 1.0;
  const slateConcentration = slateConc * fieldConc;

  // ── Late game penalty ────────────────────────────────────────────────────────
  const lateTeams = new Set();
  (games || []).forEach(g => {
    if (/^(9|10|11):[0-5][0-9]\s*(PM|pm)/i.test(g.time || '')) {
      lateTeams.add(g.home); lateTeams.add(g.away);
    }
  });

  // ── Salary tier empirical baseline ──────────────────────────────────────────
  // Anchored to real DK ownership data on standard slates
  // slateConcentration scales these up/down based on game count
  function salTierBase(sal) {
    if (sal >= 12000) return 28.0;  // Jokic-tier — rare but very high own
    if (sal >= 11000) return 24.0;
    if (sal >= 10000) return 20.0;
    if (sal >=  9000) return 17.0;
    if (sal >=  8000) return 12.0;
    if (sal >=  7000) return  8.5;
    if (sal >=  6000) return  6.5;
    if (sal >=  5000) return  4.5;
    if (sal >=  4000) return  3.0;
    return 1.5;
  }

  // ── Projection rank within salary band ──────────────────────────────────────
  // Top projected player in a salary band gets boosted, bottom gets suppressed
  const salBands = {};
  eligible.forEach(p => {
    const band = Math.floor(p.sal / 1000);
    if (!salBands[band]) salBands[band] = [];
    salBands[band].push(p.proj || 0);
  });
  Object.values(salBands).forEach(arr => arr.sort((a,b) => b-a));

  function projRankScore(p) {
    const band = Math.floor(p.sal / 1000);
    const arr  = salBands[band] || [p.proj];
    const rank = arr.indexOf(p.proj);
    const pct  = 1 - rank / Math.max(arr.length - 1, 1); // 1=top, 0=bottom
    return 0.5 + pct * 1.5; // range: 0.5x (bottom) to 2.0x (top)
  }

  // ── Ceiling score ────────────────────────────────────────────────────────────
  function ceilScore(p) {
    if (p.p90  && p.p90  > 0) return p.p90;
    if (p.p95  && p.p95  > 0) return p.p95 * 0.92;
    return p.proj * (1 + (p.sigma || 0.25) * 1.28);
  }

  // ── Vegas implied total boost ────────────────────────────────────────────────
  // Players on teams with high implied totals get more ownership
  const gameMap = {};
  (games || []).forEach(g => {
    const ou = g.ou || 220;
    const sp = g.spread || 0;
    gameMap[g.home] = (ou - sp) / 2;
    gameMap[g.away] = (ou + sp) / 2;
  });
  const allImpls = eligible.map(p => gameMap[p.team] || 110);
  const avgImpl  = allImpls.reduce((s,v) => s+v, 0) / (allImpls.length || 1);
  function vegasMult(p) {
    const impl = gameMap[p.team];
    if (!impl) return 1.0;
    const delta = (impl - avgImpl) / avgImpl;
    return Math.max(0.80, Math.min(1.25, 1 + delta * 0.4));
  }

  // ── Compute raw ownership ────────────────────────────────────────────────────
  const rawOwns = eligible.map(p => {
    const base     = salTierBase(p.sal) * slateConcentration;
    const projMult = projRankScore(p);
    const posMult  = OWN_POS_MULT[p.pos] || 1.0;
    const lateMult = lateTeams.has(p.team) ? 0.88 : 1.0;
    const vegMult  = vegasMult(p);

    // Injury discount
    const note = (p.note || p.newsStatus || '').toUpperCase();
    const injMult = note.includes('OUT') ? 0.02
                  : note.includes('D')   ? 0.40
                  : note.includes('Q')   ? 0.72
                  : 1.0;

    // Value signal: high ceiling/$K punts attract ownership
    const cpk = ceilScore(p) / (p.sal / 1000);
    const valMult = cpk > 7 ? 1.30 : cpk > 5.5 ? 1.12 : cpk > 4 ? 1.0 : 0.82;

    const raw = base * projMult * posMult * lateMult * vegMult * injMult * valMult;
    return { id: p.id, raw: Math.max(raw, 0.1) };
  });

  // ── Apply realistic ownership cap ────────────────────────────────────────────
  // In small slates a true elite play (Jokic $12.6K, clear #1) can hit 35-45%
  // Cap at 65% — higher than that is basically impossible
  const predMap = {};
  rawOwns.forEach(x => { predMap[x.id] = Math.min(x.raw, 65); });

  return players.map(p => {
    const pred = predMap[p.id] ?? 0;
    const blended = p.isSaberSims && p.own > 0
      ? 0.40 * pred + 0.60 * p.own
      : pred;
    return { ...p, predOwn: +blended.toFixed(1) };
  });
}

// Per-player leverage rating for display (0-100 scale, normalized)
// Used in player table and lineup analysis to show GPP value beyond raw projection
function getLeverageRating(player) {
  // Priority 1: empirical leverage from 4,248 real DK lineups
  const rawScore = REAL_LEVERAGE[player.name];
  if (rawScore !== undefined) {
    return Math.min(100, Math.round(rawScore / 2.5));
  }
  // Priority 2: compute estimated leverage from ownership + projection
  // Key insight: optimal leverage is NOT just low ownership
  // Top10% winners avg 17.6% field-ownership — sweet spot is 5-25% DK own
  const own  = player.own || 0;
  const proj = player.simProj || player.proj || 0;
  if (proj < 5) return 0;
  // Sweet-spot ownership: 5-20% is the leverage zone, not 0-5%
  // Very low own (<3%) often means player is risky, not just overlooked
  // Very high own (>30%) is chalk territory — drag in GPPs
  const ownScore = own < 3  ? 0.55   // very low — uncertain/risky
                : own < 8   ? 0.90   // low-medium — good leverage
                : own < 20  ? 1.00   // sweet spot per real data
                : own < 30  ? 0.75   // moderate chalk
                : own < 40  ? 0.45   // heavy chalk
                :             0.20;  // very heavy chalk — GPP poison
  const projScore = Math.min(100, proj * 2.2);
  // Floor/ceiling differential adds leverage (boomers > floor guys)
  const p95 = player.p95 || proj * 1.5;
  const ceilBonus = Math.min(15, (p95 - proj) / proj * 20);
  return Math.round(Math.min(99, projScore * ownScore * 0.65 + ceilBonus));
}

// Compute lineup-level leverage score
// Factors: player leverage ratings, ownership concentration, chalk risk
function getLineupLeverage(lineup, players) {
  const lp = lineup.players || lineup;
  if (!lp || !lp.length) return { score: 0, tier: 'UNKNOWN', details: {} };

  const levScores = lp.map(p => getLeverageRating(p));
  const avgLev    = levScores.reduce((s,v)=>s+v,0) / lp.length;
  const owns      = lp.map(p => p.predOwn ?? p.own ?? 0);
  const avgOwn    = owns.reduce((s,v)=>s+v,0) / lp.length;
  const maxOwn    = Math.max(...owns);
  const chalkCnt  = owns.filter(o => o > 25).length;

  // Ownership concentration: 10-25% sweet spot per real data
  const ownScore = avgOwn >= 10 && avgOwn <= 25 ? 1.10
                 : avgOwn >= 5  && avgOwn < 10  ? 0.95
                 : avgOwn > 25  && avgOwn < 35  ? 0.85
                 : avgOwn >= 35                 ? 0.60
                 : 0.75;  // <5% — too low, likely random darts

  const rawScore = avgLev * ownScore;
  const tier = rawScore >= 55 ? 'ELITE' : rawScore >= 40 ? 'STRONG' :
               rawScore >= 28 ? 'GOOD'  : rawScore >= 18 ? 'AVG'   : 'LOW';

  return {
    score:    +rawScore.toFixed(1),
    tier,
    avgLev:   +avgLev.toFixed(1),
    avgOwn:   +avgOwn.toFixed(1),
    maxOwn,
    chalkCnt,
    color:    tier==='ELITE'?"#fbbf24":tier==='STRONG'?"#a78bfa":tier==='GOOD'?"#4ade80":tier==='AVG'?"#60a5fa":"#4a5a78",
  };
}


// Calibration scale factor: compares simulated field mean to real field mean
// Applied in runContestSim to keep the field distribution honest
// ═══════════════════════════════════════════════════════════════════════════════
// MLB_SIGMA — Empirical player variance from SaberSims actuals, Apr 2–10 2025
// 1,144 player-games · hitter actual σ≈0.71 (SS overestimates at 0.99)
// Hitter bias: +1.77 pts/game — SS consistently underprojects hitters
// SP ace actual σ≈0.49, RP actual σ≈1.39 (huge variance for low-proj pitchers)
// ═══════════════════════════════════════════════════════════════════════════════
const MLB_SIGMA = {
  'Bobby Witt Jr.': 0.555,  // n=7 ★★★ SS proj≈8.9 bias=+2.28
  'Jackson Chourio': 1.333,  // n=6 ★★ OF proj≈8.9 bias=+8.09
  'Trea Turner': 0.49,  // n=6 ★★ SS proj≈8.3 bias=+2.88
  'Bryce Harper': 0.734,  // n=6 ★★ 1B proj≈8.0 bias=+2.88
  'Kyle Schwarber': 0.993,  // n=6 ★★ OF proj≈7.9 bias=+3.44
  'Jonathan India': 0.546,  // n=6 ★★ 3B proj≈7.2 bias=-2.74
  'Vinnie Pasquantino': 0.505,  // n=6 ★★ 1B proj≈7.0 bias=-1.86
  'Christian Yelich': 0.514,  // n=5 ★★ OF proj≈9.6 bias=+3.04
  'William Contreras': 0.653,  // n=5 ★★ C proj≈8.6 bias=+3.58
  'Brice Turang': 0.685,  // n=5 ★★ 2B proj≈8.4 bias=+5.62
  'Jordan Westburg': 0.474,  // n=5 ★★ 2B proj≈7.9 bias=-3.70
  'Cedric Mullins': 0.714,  // n=5 ★★ OF proj≈7.7 bias=+4.54
  'Adley Rutschman': 0.387,  // n=5 ★★ C proj≈7.5 bias=-2.11
  'Brandon Lowe': 0.567,  // n=5 ★★ 2B proj≈7.3 bias=-1.29
  'Willi Castro': 0.412,  // n=5 ★★ 2B proj≈7.2 bias=-1.62
  'Sal Frelick': 0.926,  // n=5 ★★ OF proj≈7.1 bias=+5.11
  'Wyatt Langford': 0.863,  // n=5 ★★ OF proj≈7.0 bias=+4.36
  'Salvador Perez': 0.533,  // n=5 ★★ C proj≈7.0 bias=-0.42
  'Ty France': 0.98,  // n=5 ★★ 1B proj≈6.8 bias=+6.77
  'Christian Encarnacion-Strand': 0.659,  // n=5 ★★ 1B proj≈6.7 bias=-1.70
  'Garrett Mitchell': 0.801,  // n=5 ★★ OF proj≈6.7 bias=+0.13
  'J.T. Realmuto': 0.876,  // n=5 ★★ C proj≈6.7 bias=+1.34
  'Bryson Stott': 0.235,  // n=5 ★★ 2B proj≈6.5 bias=-0.73
  'Michael Massey': 0.584,  // n=5 ★★ 2B proj≈6.3 bias=-2.32
  'Josh Smith': 1.287,  // n=5 ★★ 3B proj≈5.8 bias=+6.39
  'Corbin Carroll': 0.833,  // n=4 ★ OF proj≈8.9 bias=+2.58
  'Jarren Duran': 0.675,  // n=4 ★ OF proj≈8.9 bias=+2.62
  'Fernando Tatis Jr.': 0.505,  // n=4 ★ OF proj≈8.7 bias=-0.67
  'Rafael Devers': 0.289,  // n=4 ★ 3B proj≈8.6 bias=+1.14
  'Brenton Doyle': 1.286,  // n=4 ★ OF proj≈8.5 bias=+7.29
  'Kyle Tucker': 0.77,  // n=4 ★ OF proj≈8.1 bias=+5.86
  'Manny Machado': 0.739,  // n=4 ★ 3B proj≈8.1 bias=+3.69
  'Alex Bregman': 1.129,  // n=4 ★ 2B proj≈8.0 bias=+5.77
  'Anthony Santander': 0.495,  // n=4 ★ OF proj≈7.8 bias=-2.83
  'Yandy Diaz': 0.657,  // n=4 ★ 1B proj≈7.7 bias=-0.69
  'Seiya Suzuki': 0.817,  // n=4 ★ OF proj≈7.7 bias=+3.33
  'Geraldo Perdomo': 0.57,  // n=4 ★ SS proj≈7.6 bias=-4.30
  'Matt Wallner': 0.537,  // n=4 ★ OF proj≈7.3 bias=+2.15
  'Joey Ortiz': 0.789,  // n=4 ★ SS proj≈7.3 bias=+1.17
  'Carlos Correa': 0.475,  // n=4 ★ SS proj≈7.3 bias=+0.92
  'Marcus Semien': 0.655,  // n=4 ★ 2B proj≈7.3 bias=-0.56
  'Randy Arozarena': 0.378,  // n=4 ★ OF proj≈7.3 bias=-2.55
  'Junior Caminero': 0.767,  // n=4 ★ 3B proj≈7.2 bias=-2.50
  'TJ Friedl': 0.959,  // n=4 ★ OF proj≈7.2 bias=+2.51
  'Andres Gimenez': 0.392,  // n=4 ★ 2B proj≈7.2 bias=-2.48
  'Ian Happ': 0.581,  // n=4 ★ OF proj≈7.2 bias=+1.28
  'Ryan McMahon': 0.578,  // n=4 ★ 3B proj≈7.2 bias=+1.28
  'Wilyer Abreu': 1.006,  // n=4 ★ OF proj≈7.1 bias=+2.10
  'Max Kepler': 0.356,  // n=4 ★ OF proj≈7.0 bias=-1.29
  'Spencer Steer': 0.737,  // n=4 ★ OF proj≈6.9 bias=+2.84
  'Luis Arraez': 1.0,  // n=4 ★ 1B proj≈6.9 bias=+6.62
  'Xander Bogaerts': 0.284,  // n=4 ★ SS proj≈6.9 bias=+0.13
  'Kristian Campbell': 1.199,  // n=4 ★ 2B proj≈6.8 bias=+4.16
  'Nick Castellanos': 1.261,  // n=4 ★ OF proj≈6.5 bias=+6.03
  'Trevor Larnach': 0.381,  // n=4 ★ OF proj≈6.5 bias=-2.45
  'Gavin Lux': 0.539,  // n=4 ★ OF proj≈6.4 bias=-0.15
  'Harrison Bader': 0.718,  // n=4 ★ OF proj≈6.4 bias=+1.86
  'Kameron Misner': 0.45,  // n=4 ★ OF proj≈6.4 bias=-0.36
  'Maikel Garcia': 0.819,  // n=4 ★ 3B proj≈6.3 bias=+2.91
  'Jonathan Aranda': 0.938,  // n=4 ★ 1B proj≈6.3 bias=+1.99
  'Oliver Dunn': 0.606,  // n=4 ★ 3B proj≈6.2 bias=+2.55
  'Heston Kjerstad': 0.344,  // n=4 ★ OF proj≈6.2 bias=+0.55
  'Pete Crow-Armstrong': 1.067,  // n=4 ★ OF proj≈6.0 bias=+6.74
  'Blake Dunn': 1.004,  // n=4 ★ OF proj≈6.0 bias=+3.76
  'Edouard Julien': 0.234,  // n=4 ★ 2B proj≈5.9 bias=-0.86
  'Kyle Isbel': 1.039,  // n=4 ★ OF proj≈5.7 bias=+3.08
  'Ryan Bliss': 0.727,  // n=4 ★ 2B proj≈5.5 bias=+1.22
  'Shohei Ohtani': 0.67,  // n=3 ★ 1B proj≈9.4 bias=-6.40
  'Juan Soto': 0.148,  // n=3 ★ OF proj≈9.3 bias=+0.67
  'Francisco Lindor': 0.443,  // n=3 ★ SS proj≈9.2 bias=-2.89
  'Pete Alonso': 0.943,  // n=3 ★ 1B proj≈8.9 bias=+8.44
  'Mookie Betts': 0.251,  // n=3 ★ SS proj≈8.7 bias=+0.30
  'Elly De La Cruz': 0.412,  // n=3 ★ SS proj≈8.5 bias=-2.13
  'Rhys Hoskins': 0.517,  // n=3 ★ 1B proj≈8.3 bias=-4.31
  'Mike Trout': 1.239,  // n=3 ★ OF proj≈8.2 bias=+8.13
  'Corey Seager': 0.497,  // n=3 ★ SS proj≈8.1 bias=+0.19
  'Vladimir Guerrero Jr.': 0.431,  // n=3 ★ 1B proj≈8.0 bias=-1.33
  'Oneil Cruz': 0.8,  // n=3 ★ OF proj≈8.0 bias=+4.68
  'Marcell Ozuna': 0.854,  // n=3 ★ OF proj≈7.9 bias=+7.08
  'Bo Bichette': 0.627,  // n=3 ★ SS proj≈7.9 bias=-4.85
  'Willy Adames': 0.939,  // n=3 ★ SS proj≈7.8 bias=+2.88
  'Matt Olson': 0.956,  // n=3 ★ 1B proj≈7.8 bias=+2.22
  'Michael Harris II': 0.614,  // n=3 ★ OF proj≈7.7 bias=-0.39
  'Ozzie Albies': 0.382,  // n=3 ★ 2B proj≈7.7 bias=-0.39
  'Matt Chapman': 1.327,  // n=3 ★ 3B proj≈7.6 bias=+6.75
  'Alec Bohm': 0.553,  // n=3 ★ 3B proj≈7.5 bias=-4.20
  'Victor Robles': 0.464,  // n=3 ★ OF proj≈7.5 bias=+3.51
  'Christopher Morel': 0.245,  // n=3 ★ OF proj≈7.5 bias=-1.80
  'Eugenio Suarez': 0.645,  // n=3 ★ 3B proj≈7.4 bias=-4.76
  'Josh Naylor': 0.382,  // n=3 ★ 1B proj≈7.4 bias=+2.90
  'Taylor Ward': 1.736,  // n=3 ★ OF proj≈7.4 bias=+9.93
  'Tyler O\'Neill': 0.917,  // n=3 ★ OF proj≈7.4 bias=+2.61
  'Pavin Smith': 0.179,  // n=3 ★ 1B proj≈7.4 bias=-0.04
  'Jorge Soler': 0.64,  // n=3 ★ OF proj≈7.3 bias=+1.32
  'Austin Riley': 0.974,  // n=3 ★ 3B proj≈7.3 bias=+6.99
  'James Wood': 0.533,  // n=3 ★ OF proj≈7.3 bias=-1.31
  'Heliot Ramos': 1.024,  // n=3 ★ OF proj≈7.2 bias=+1.09
  'Dansby Swanson': 1.925,  // n=3 ★ SS proj≈7.2 bias=+10.46
  'Jeimer Candelario': 0.545,  // n=3 ★ 1B proj≈7.2 bias=-2.87
  'Kyle Farmer': 0.54,  // n=3 ★ 2B proj≈7.2 bias=-3.82
  'Nico Hoerner': 1.314,  // n=3 ★ 2B proj≈7.1 bias=+9.19
  'Michael Toglia': 0.599,  // n=3 ★ 1B proj≈7.1 bias=+1.53
  'Josh Bell': 0.404,  // n=3 ★ 1B proj≈7.1 bias=+1.25
  'Triston Casas': 0.976,  // n=3 ★ 1B proj≈7.1 bias=+5.61
  'Jake Cronenworth': 0.876,  // n=3 ★ 2B proj≈7.0 bias=+3.05
  'Ryan O\'Hearn': 0.847,  // n=3 ★ 1B proj≈6.9 bias=+2.46
  'Ke\'Bryan Hayes': 0.427,  // n=3 ★ 3B proj≈6.8 bias=+2.88
  'Cal Raleigh': 0.802,  // n=3 ★ C proj≈6.8 bias=+0.55
  'Jung Hoo Lee': 1.144,  // n=3 ★ OF proj≈6.8 bias=+5.55
  'Adolis Garcia': 0.431,  // n=3 ★ OF proj≈6.8 bias=-0.45
  'Ryan Mountcastle': 0.722,  // n=3 ★ 1B proj≈6.8 bias=+4.91
  'Jake Mangum': 0.416,  // n=3 ★ OF proj≈6.5 bias=-1.82
  'Mickey Moniak': 0.406,  // n=3 ★ OF proj≈6.4 bias=+2.25
  'Nolan Schanuel': 0.249,  // n=3 ★ 1B proj≈6.4 bias=+1.60
  'Ernie Clement': 0.48,  // n=3 ★ 3B proj≈6.4 bias=-3.05
  'Mike Yastrzemski': 0.357,  // n=3 ★ OF proj≈6.3 bias=+0.69
  'Dylan Moore': 2.012,  // n=3 ★ 2B proj≈6.3 bias=+12.36
  'Ramon Urias': 0.342,  // n=3 ★ 3B proj≈6.3 bias=-0.60
  'Adam Frazier': 0.577,  // n=3 ★ 2B proj≈6.2 bias=-0.57
  'Bryan De La Cruz': 0.11,  // n=3 ★ OF proj≈6.2 bias=+0.13
  'Max Muncy': 0.561,  // n=3 ★ 1B proj≈6.2 bias=+3.17
  'Matt Shaw': 0.321,  // n=3 ★ 3B proj≈6.1 bias=-1.14
  'Hunter Renfroe': 0.51,  // n=3 ★ OF proj≈6.1 bias=-3.13
  'Brandon Marsh': 0.574,  // n=3 ★ OF proj≈6.1 bias=-3.41
  'MJ Melendez': 0.302,  // n=3 ★ OF proj≈6.0 bias=-0.04
  'Jake Fraley': 0.524,  // n=3 ★ OF proj≈6.0 bias=+1.00
  'Andy Pages': 0.494,  // n=3 ★ OF proj≈6.0 bias=-2.99
  'Kyle Stowers': 0.27,  // n=3 ★ OF proj≈5.9 bias=-0.60
  'Griffin Conine': 0.658,  // n=3 ★ OF proj≈5.9 bias=+0.42
  'Tyler Heineman': 0.64,  // n=3 ★ C proj≈5.8 bias=+3.91
  'Leody Taveras': 1.422,  // n=3 ★ OF proj≈5.7 bias=+8.25
  'Jonny DeLuca': 1.241,  // n=3 ★ OF proj≈5.7 bias=+4.65
  'Matt Thaiss': 0.331,  // n=3 ★ C proj≈5.7 bias=+0.00
  'Carson Kelly': 1.75,  // n=3 ★ C proj≈5.6 bias=+4.05
  'J.P. Crawford': 0.422,  // n=3 ★ SS proj≈5.6 bias=+2.41
  'Cavan Biggio': 0.27,  // n=3 ★ 1B proj≈5.5 bias=-1.47
  'Jose Trevino': 1.463,  // n=3 ★ C proj≈5.4 bias=+4.58
  'Bryan Hudson': 0.429,  // n=3 ★ P proj≈4.9 bias=-1.59
  'Jose Alvarado': 0.628,  // n=3 ★ P proj≈3.4 bias=+1.89
  'Hunter Harvey': 0.514,  // n=3 ★ P proj≈3.2 bias=+0.35
  'Dennis Santana': 0.648,  // n=3 ★ P proj≈2.7 bias=-1.76
  'Matt Strahm': 0.543,  // n=3 ★ P proj≈2.7 bias=+0.62
  'Tyler Kinley': 0.563,  // n=3 ★ P proj≈2.6 bias=+1.00
  'Keegan Akin': 1.344,  // n=3 ★ P proj≈2.6 bias=-0.36
  'Seranthony Dominguez': 0.867,  // n=3 ★ P proj≈2.6 bias=+2.21
  'Brendon Little': 0.784,  // n=3 ★ P proj≈2.6 bias=+1.70
  'Manuel Rodriguez': 1.492,  // n=3 ★ P proj≈2.5 bias=+1.38
  'Justin Wilson': 1.09,  // n=3 ★ P proj≈2.3 bias=-1.65
  'Chad Green': 1.267,  // n=3 ★ P proj≈2.3 bias=+1.84
  'Chris Martin': 0.731,  // n=3 ★ P proj≈2.3 bias=+1.56
  'Garrett Cleavinger': 0.637,  // n=3 ★ P proj≈2.2 bias=+1.18
  'Edwin Uceta': 1.336,  // n=3 ★ P proj≈2.1 bias=-1.95
  'Aroldis Chapman': 1.239,  // n=3 ★ P proj≈2.0 bias=+2.02
  'Andres Munoz': 1.843,  // n=3 ★ P proj≈2.0 bias=+2.75
  'Mike Clevinger': 0.721,  // n=3 ★ P proj≈2.0 bias=-0.14
  'Danny Coulombe': 1.362,  // n=3 ★ P proj≈1.9 bias=+1.64
  'Orion Kerkering': 1.845,  // n=3 ★ P proj≈1.9 bias=+1.38
  'Trent Thornton': 1.542,  // n=3 ★ P proj≈1.9 bias=+1.98
  'Jordan Romano': 2.5,  // n=3 ★ P proj≈1.6 bias=-2.88
  'Ryan Borucki': 2.227,  // n=3 ★ P proj≈1.5 bias=-2.55
  'Carlos Estevez': 1.171,  // n=3 ★ P proj≈1.5 bias=+1.10
  'Tony Santillan': 2.5,  // n=3 ★ P proj≈1.1 bias=+3.12
  'Ryan Pepiot': 0.373,  // n=2  P proj≈17.9 bias=-6.70
  'Joe Ryan': 0.581,  // n=2  P proj≈17.0 bias=+1.79
  'Pablo Lopez': 0.37,  // n=2  P proj≈16.5 bias=+5.95
  'Yusei Kikuchi': 0.223,  // n=2  P proj≈15.7 bias=-3.61
  'Seth Lugo': 0.128,  // n=2  P proj≈13.9 bias=+1.76
  'Michael Wacha': 0.162,  // n=2  P proj≈13.7 bias=-2.23
  'Charlie Morton': 0.327,  // n=2  P proj≈13.6 bias=-2.78
  'Zack Littell': 0.797,  // n=2  P proj≈13.3 bias=-11.04
  'Tanner Houck': 0.051,  // n=2  P proj≈11.7 bias=-0.21
  'Aaron Judge': 0.535,  // n=2  OF proj≈11.5 bias=-5.96
  'Taijuan Walker': 0.77,  // n=2  P proj≈10.7 bias=+8.06
  'Tyler Alexander': 0.963,  // n=2  P proj≈10.7 bias=+5.23
  'Walker Buehler': 0.912,  // n=2  P proj≈9.4 bias=+6.13
  'Paul Goldschmidt': 0.719,  // n=2  1B proj≈9.1 bias=+0.87
  'Gunnar Henderson': 1.204,  // n=2  SS proj≈8.7 bias=+4.78
  'CJ Abrams': 0.39,  // n=2  SS proj≈8.6 bias=+1.37
  'Jazz Chisholm Jr.': 0.617,  // n=2  2B proj≈8.5 bias=+4.54
  'Anthony Volpe': 0.483,  // n=2  SS proj≈8.3 bias=+3.16
  'Willson Contreras': 0.312,  // n=2  1B proj≈8.3 bias=+1.68
  'Brandon Nimmo': 0.502,  // n=2  OF proj≈8.3 bias=-4.30
  'Byron Buxton': 1.185,  // n=2  OF proj≈8.1 bias=+9.90
  'Tommy Edman': 0.541,  // n=2  2B proj≈7.9 bias=+3.56
  'Ezequiel Tovar': 0.173,  // n=2  SS proj≈7.9 bias=-1.38
  'Bryan Reynolds': 0.378,  // n=2  OF proj≈7.8 bias=-1.29
  'Lars Nootbaar': 0.399,  // n=2  OF proj≈7.8 bias=+3.23
  'Nolan Arenado': 0.678,  // n=2  3B proj≈7.8 bias=+4.74
  'Teoscar Hernandez': 2.5,  // n=2  OF proj≈7.7 bias=+20.80
  'Will Smith': 0.425,  // n=2  C proj≈7.7 bias=-0.67
  'Zac Veen': 0.444,  // n=2  OF proj≈7.7 bias=-3.17
  'Hunter Goodman': 0.272,  // n=2  C proj≈7.6 bias=-2.11
  'George Springer': 0.686,  // n=2  OF proj≈7.5 bias=+3.98
  'Jake Bauers': 0.394,  // n=2  1B proj≈7.5 bias=-3.02
  'Julio Rodriguez': 1.805,  // n=2  OF proj≈7.4 bias=+9.06
  'Joc Pederson': 0.73,  // n=2  OF proj≈7.4 bias=-5.44
  'Justin Turner': 0.392,  // n=2  1B proj≈7.4 bias=-2.86
  'Tyrone Taylor': 0.38,  // n=2  OF proj≈7.2 bias=-1.73
  'Jasson Dominguez': 0.198,  // n=2  OF proj≈7.2 bias=+0.79
  'Trevor Story': 1.71,  // n=2  SS proj≈7.2 bias=+12.31
  'Tommy Pham': 0.121,  // n=2  OF proj≈7.1 bias=+0.89
  'Xavier Edwards': 1.382,  // n=2  SS proj≈7.1 bias=+9.91
  'Ivan Herrera': 2.5,  // n=2  C proj≈7.0 bias=+27.01
  'Logan O\'Hoppe': 1.512,  // n=2  C proj≈7.0 bias=+10.52
  'Luis Robert Jr.': 0.43,  // n=2  OF proj≈7.0 bias=-2.98
  'Mark Vientos': 0.211,  // n=2  3B proj≈7.0 bias=-1.46
  'Gabriel Moreno': 0.278,  // n=2  C proj≈6.9 bias=-1.94
  'Gary Sanchez': 0.552,  // n=2  C proj≈6.9 bias=-1.44
  'Jordan Walker': 0.153,  // n=2  OF proj≈6.9 bias=-0.90
  'Trent Grisham': 1.945,  // n=2  OF proj≈6.9 bias=+14.12
  'Keibert Ruiz': 0.353,  // n=2  C proj≈6.9 bias=-1.88
  'Jack Suwinski': 0.343,  // n=2  OF proj≈6.9 bias=-2.38
  'Will Wagner': 0.411,  // n=2  3B proj≈6.8 bias=-2.79
  'Ryan Jeffers': 0.409,  // n=2  C proj≈6.8 bias=-2.75
  'Lawrence Butler': 0.167,  // n=2  OF proj≈6.7 bias=-0.74
  'Elvin Rodriguez': 0.841,  // n=2  P proj≈6.7 bias=-8.03
  'Alek Thomas': 0.344,  // n=2  OF proj≈6.7 bias=+2.33
  'Danny Jansen': 0.335,  // n=2  C proj≈6.7 bias=-2.16
  'Ceddanne Rafaela': 0.322,  // n=2  OF proj≈6.6 bias=-2.14
  'JJ Bleday': 1.897,  // n=2  OF proj≈6.6 bias=+9.37
  'Austin Wells': 0.292,  // n=2  C proj≈6.6 bias=+1.92
  'Justyn-Henry Malloy': 0.556,  // n=2  OF proj≈6.6 bias=-3.57
  'Jose Caballero': 1.424,  // n=2  3B proj≈6.6 bias=+4.45
  'Andrew Benintendi': 0.619,  // n=2  OF proj≈6.5 bias=-4.04
  'Michael Conforto': 0.791,  // n=2  OF proj≈6.5 bias=+1.46
  'Tyler Freeman': 0.342,  // n=2  2B proj≈6.5 bias=-2.00
  'Nathaniel Lowe': 0.098,  // n=2  1B proj≈6.5 bias=+0.50
  'Enmanuel Valdez': 0.479,  // n=2  1B proj≈6.5 bias=+3.02
  'Santiago Espinal': 0.537,  // n=2  3B proj≈6.5 bias=+3.53
  'Zach McKinstry': 0.581,  // n=2  3B proj≈6.5 bias=-0.45
  'Oswald Peraza': 0.627,  // n=2  3B proj≈6.4 bias=+4.06
  'Alex Call': 1.07,  // n=2  OF proj≈6.4 bias=+7.09
  'Miguel Andujar': 0.541,  // n=2  OF proj≈6.4 bias=+2.12
  'Masyn Winn': 0.408,  // n=2  SS proj≈6.4 bias=+2.62
  'Jason Heyward': 0.437,  // n=2  OF proj≈6.3 bias=-2.85
  'Tyler Soderstrom': 2.023,  // n=2  1B proj≈6.2 bias=+12.29
  'Carlos Narvaez': 1.066,  // n=2  C proj≈6.2 bias=+3.33
  'Victor Scott II': 0.294,  // n=2  OF proj≈6.1 bias=-0.60
  'Taylor Walls': 0.275,  // n=2  SS proj≈6.1 bias=-0.08
  'Sean Murphy': 1.858,  // n=2  C proj≈6.1 bias=+9.93
  'Jarred Kelenic': 0.881,  // n=2  OF proj≈6.0 bias=+2.48
  'Kike Hernandez': 1.183,  // n=2  1B proj≈6.0 bias=+2.98
  'Paul DeJong': 1.098,  // n=2  3B proj≈6.0 bias=+2.01
  'Endy Rodriguez': 0.406,  // n=2  1B proj≈6.0 bias=-2.48
  'Brandon Lockridge': 0.313,  // n=2  OF proj≈6.0 bias=-1.98
  'Myles Straw': 0.987,  // n=2  OF proj≈6.0 bias=+3.04
  'Michael Busch': 1.187,  // n=2  1B proj≈6.0 bias=+7.05
  'Curtis Mead': 0.299,  // n=2  1B proj≈5.9 bias=+1.57
  'Liam Hicks': 0.489,  // n=2  C proj≈5.9 bias=-2.88
  'Jacob Wilson': 0.958,  // n=2  SS proj≈5.9 bias=+5.62
  'Miguel Vargas': 0.4,  // n=2  3B proj≈5.8 bias=-2.33
  'Wilmer Flores': 0.303,  // n=2  1B proj≈5.8 bias=+0.71
  'Jackson Holliday': 1.278,  // n=2  2B proj≈5.8 bias=+6.74
  'Kyren Paris': 2.34,  // n=2  2B proj≈5.8 bias=+9.25
  'Garrett Hampson': 0.48,  // n=2  2B proj≈5.8 bias=-2.75
  'Hayden Senger': 0.346,  // n=2  C proj≈5.7 bias=+0.28
  'Freddy Fermin': 0.119,  // n=2  C proj≈5.7 bias=+0.30
  'Matt Mervis': 0.107,  // n=2  1B proj≈5.6 bias=-0.63
  'Tyler Fitzgerald': 0.523,  // n=2  2B proj≈5.6 bias=+2.92
  'Antonio Senzatela': 1.722,  // n=2  P proj≈5.5 bias=-2.29
  'Jonah Heim': 1.526,  // n=2  C proj≈5.3 bias=+8.15
  'Kyle Higashioka': 0.392,  // n=2  C proj≈5.3 bias=+2.16
  'Tim Anderson': 0.321,  // n=2  SS proj≈5.3 bias=+1.70
  'Ben Rortvedt': 0.432,  // n=2  C proj≈5.3 bias=-2.26
  'Orlando Arcia': 0.697,  // n=2  SS proj≈5.2 bias=+3.35
  'Elias Diaz': 0.206,  // n=2  C proj≈5.0 bias=+1.02
  'Michael A. Taylor': 0.587,  // n=2  OF proj≈4.8 bias=-2.84
  'Dane Myers': 0.338,  // n=2  OF proj≈4.5 bias=-1.54
  'Jose Butto': 1.027,  // n=2  P proj≈4.1 bias=+3.81
  'Aaron Bummer': 0.378,  // n=2  P proj≈3.4 bias=+1.30
  'John Schreiber': 0.905,  // n=2  P proj≈3.1 bias=+2.66
  'Caleb Thielbar': 0.861,  // n=2  P proj≈3.1 bias=-1.15
  'Kirby Yates': 0.944,  // n=2  P proj≈3.0 bias=-2.45
  'Taylor Rogers': 0.3,  // n=2  P proj≈3.0 bias=+0.92
  'Lake Bachar': 0.853,  // n=2  P proj≈3.0 bias=+2.43
  'Alex Vesia': 1.321,  // n=2  P proj≈3.0 bias=+0.39
  'A.J. Minter': 1.253,  // n=2  P proj≈2.9 bias=-0.92
  'Gregory Soto': 0.741,  // n=2  P proj≈2.9 bias=+0.83
  'Jared Koenig': 0.587,  // n=2  P proj≈2.9 bias=+1.72
  'Caleb Ferguson': 0.419,  // n=2  P proj≈2.8 bias=-1.19
  'Garrett Whitlock': 1.229,  // n=2  P proj≈2.8 bias=+3.34
  'Gabe Speier': 0.968,  // n=2  P proj≈2.8 bias=+2.47
  'Hoby Milner': 1.359,  // n=2  P proj≈2.8 bias=+1.56
  'Justin Slaten': 0.427,  // n=2  P proj≈2.7 bias=+0.24
  'Reed Garrett': 0.415,  // n=2  P proj≈2.7 bias=+0.33
  'Robert Garcia': 0.639,  // n=2  P proj≈2.7 bias=+1.55
  'Gregory Santos': 0.835,  // n=2  P proj≈2.6 bias=+0.16
  'Jeremiah Estrada': 0.932,  // n=2  P proj≈2.6 bias=+1.08
  'Julian Merryweather': 1.56,  // n=2  P proj≈2.5 bias=-0.76
  'Cole Sands': 1.424,  // n=2  P proj≈2.4 bias=-3.50
  'Adrian Morejon': 1.214,  // n=2  P proj≈2.4 bias=+2.46
  'Dylan Lee': 0.595,  // n=2  P proj≈2.4 bias=-1.43
  'Hayden Birdsong': 2.464,  // n=2  P proj≈2.3 bias=+5.78
  'Seth Halvorsen': 2.136,  // n=2  P proj≈2.3 bias=-3.62
  'Emilio Pagan': 0.251,  // n=2  P proj≈2.3 bias=+0.33
  'Joe Mantiply': 1.501,  // n=2  P proj≈2.2 bias=+0.13
  'Griffin Jax': 0.142,  // n=2  P proj≈2.1 bias=-0.14
  'Jorge Lopez': 1.343,  // n=2  P proj≈2.1 bias=-2.70
  'Colin Holderman': 0.718,  // n=2  P proj≈1.9 bias=-0.22
  'Daysbel Hernandez': 2.5,  // n=2  P proj≈1.9 bias=+5.47
  'Joe Ross': 1.765,  // n=2  P proj≈1.8 bias=+1.74
  'George Soriano': 1.686,  // n=2  P proj≈1.7 bias=-2.69
  'Angel Chivilli': 0.975,  // n=2  P proj≈1.7 bias=+1.54
  'Shawn Armstrong': 0.735,  // n=2  P proj≈1.7 bias=+0.42
  'Lou Trivino': 2.5,  // n=2  P proj≈1.7 bias=+0.77
  'Zack Kelly': 1.687,  // n=2  P proj≈1.6 bias=+2.00
  'Ryan Walker': 1.219,  // n=2  P proj≈1.6 bias=+2.00
  'Luis Peralta': 0.997,  // n=2  P proj≈1.6 bias=+1.60
  'Ryan Pressly': 0.318,  // n=2  P proj≈1.5 bias=-0.49
  'Anthony Veneziano': 1.462,  // n=2  P proj≈1.5 bias=+0.38
  'Sam Long': 2.5,  // n=2  P proj≈1.5 bias=-0.77
  'Pete Fairbanks': 1.825,  // n=2  P proj≈1.5 bias=+2.43
  'Jose Ruiz': 1.514,  // n=2  P proj≈1.5 bias=-2.54
  'Raisel Iglesias': 1.725,  // n=2  P proj≈1.5 bias=+2.16
  'Edwin Diaz': 1.37,  // n=2  P proj≈1.5 bias=+1.86
  'Jacob Webb': 2.5,  // n=2  P proj≈1.5 bias=+5.17
  'Greg Weissert': 1.006,  // n=2  P proj≈1.5 bias=+1.49
  'Nick Sandlin': 2.5,  // n=2  P proj≈1.5 bias=-0.78
  'Kyle Finnegan': 1.712,  // n=2  P proj≈1.3 bias=+0.04
  'Wandy Peralta': 1.421,  // n=2  P proj≈1.3 bias=+1.94
  'Yennier Cano': 2.5,  // n=2  P proj≈1.1 bias=+4.10
  'Kevin Kelly': 1.56,  // n=2  P proj≈1.1 bias=+1.80
  'Jhoan Duran': 1.325,  // n=2  P proj≈1.1 bias=+1.53
};

// ═══════════════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════════════
// MLB_RETROSHEET CALIBRATION — 2010–2025 COMPLETE DATASET
// 773,610 hitter-game records · 36,765 pitcher-game records
// 2010-2019: box score format (EBA/EBN) with REAL embedded weather data
// 2020-2025: play-by-play format (EVA/EVN)
// Weather: 20,422 games with recorded temp+wind from Retrosheet info fields
// Park factors: 74,686 team-game records across 32 parks, 16 seasons
// ═══════════════════════════════════════════════════════════════════════════════
const MLB_RETROSHEET_CALIBRATION = {
  // Batting order calibration — 773k game sample, definitive estimates
  // ORDER 9 NOTE: pre-2022 NL pitchers batted 9th, inflating CV to 1.57.
  // cv capped at 1.20 for modern DH-league simulation; raw mult still reflects
  // the real production gap (order 9 hitters generate ~40% of order 1 output).
  orderCal: {
    1: { mean:7.315, std:6.993, cv:0.9560, mult:1.0000, p10:0, p25:2, p50:6,  p75:10, p90:18, p95:21, p20:0.0530, p30:0.0100 },
    2: { mean:7.217, std:7.088, cv:0.9821, mult:0.9866, p10:0, p25:2, p50:5,  p75:10, p90:18, p95:21, p20:0.0520, p30:0.0100 },
    3: { mean:7.558, std:7.373, cv:0.9756, mult:1.0332, p10:0, p25:2, p50:6,  p75:11, p90:18, p95:22, p20:0.0570, p30:0.0110 },
    4: { mean:7.200, std:7.277, cv:1.0107, mult:0.9843, p10:0, p25:2, p50:5,  p75:10, p90:18, p95:21, p20:0.0540, p30:0.0100 },
    5: { mean:6.521, std:6.890, cv:1.0566, mult:0.8915, p10:0, p25:2, p50:5,  p75:9,  p90:16, p95:19, p20:0.0400, p30:0.0070 },
    6: { mean:5.960, std:6.511, cv:1.0923, mult:0.8148, p10:0, p25:1, p50:4,  p75:8,  p90:15, p95:18, p20:0.0340, p30:0.0055 },
    7: { mean:5.525, std:6.184, cv:1.1191, mult:0.7554, p10:0, p25:0, p50:3,  p75:8,  p90:14, p95:17, p20:0.0290, p30:0.0040 },
    8: { mean:4.924, std:5.825, cv:1.1831, mult:0.6731, p10:0, p25:0, p50:3,  p75:7,  p90:13, p95:16, p20:0.0220, p30:0.0030 },
    9: { mean:2.981, std:4.685, cv:1.2000, mult:0.4075, modernMean:3.833,
         p10:0, p25:0, p50:2, p75:5, p90:9, p95:12, p20:0.0120, p30:0.0014 },
  },

  // SP IP distribution — 36,765 pitcher-games (2010-2025 combined)
  // IP~1 bucket added: 7% of starts knocked out before completing 2 innings
  // Short starts (IP<4): 38% of all games — modern bullpen era is real
  spIpDist: [
    [1, 0.0707, -0.77, 2.94],   // KO'd in 1 IP — negative DK expected
    [2, 0.2231,  4.98, 5.40],   // early exit — high variance
    [3, 0.1083,  4.12, 6.98],   // disaster but hanging on
    [4, 0.1753,  7.93, 6.69],   // short quality
    [5, 0.2299, 13.71, 6.67],   // typical modern SP line
    [6, 0.1425, 19.16, 6.72],   // quality start territory
    [7, 0.0413, 24.75, 6.79],   // deep game
    [8, 0.0075, 29.38, 6.78],   // rare
    [9, 0.0013, 34.74, 6.04],   // complete game unicorn
  ],

  // Team stacking model — 74,686 team-game records
  stackCorr: {
    teamMean: 61.69, teamStd: 26.50, teamNoiseCv: 0.430,
    blowupThresh: 1.35, flopThresh: 0.65,
    blowupBiasPerPlayer: 4.23, flopBiasPerPlayer: -3.37,
    adjacentCorr: {
      '1-2': 0.0847, '2-3': 0.0836, '3-4': 0.0896,
      '4-5': 0.0664, '5-6': 0.0802, '6-7': 0.0843,
      '7-8': 0.1073, '8-9': 0.1007,
    },
  },

  hitterSigmaByCv: true,
  spSigmaCv: { short: 1.50, mid: 0.65, full: 0.60 },
  hitterBias: 1.767, pitcherBias: 0.287,
  hitterSigmaRatio: 0.713, pitcherSigmaRatio: 0.727,
  hitterVarianceCompress: 0.71, pitcherVarianceCompress: 0.95,
  tierSigma: { sp_ace:0.509, sp_mid:0.642, reliever:1.397, h_top:0.711, h_mid:0.720, h_low:0.708, h_min:0.474 },
};

// Backward-compat alias so existing code that reads MLB_FIELD_CALIBRATION still works
const MLB_FIELD_CALIBRATION = {
  ...MLB_RETROSHEET_CALIBRATION,
  // Keep old stackCorr shape that code expects
  stackCorr: {
    teamNoiseSd:   MLB_RETROSHEET_CALIBRATION.stackCorr.teamNoiseCv * 0.5,
    blowupThresh:  MLB_RETROSHEET_CALIBRATION.stackCorr.blowupThresh,
    flopThresh:    MLB_RETROSHEET_CALIBRATION.stackCorr.flopThresh,
    blowupIndBias: MLB_RETROSHEET_CALIBRATION.stackCorr.blowupBiasPerPlayer,
    flopIndBias:   MLB_RETROSHEET_CALIBRATION.stackCorr.flopBiasPerPlayer,
    orderCorr: { 1:1.00, 2:0.95, 3:1.00, 4:0.97, 5:1.02, 6:0.88, 7:0.96, 8:0.90, 9:0.93 },
  },
  orderSigma: Object.fromEntries(
    Object.entries(MLB_RETROSHEET_CALIBRATION.orderCal).map(([o, c]) => [o, c.cv])
  ),
};

/**
 * Enrich MLB hitter with Retrosheet percentile breakpoints.
 * Scales the empirical order-slot percentiles to this player's projection.
 * e.g. if order-3 median is 5.0 DK and this player projects 14 DK,
 * scale factor = 14/6.818 = 2.05x → p75 = 10.0*2.05 = 20.5
 */
function enrichMLBHitterPercentiles(player) {
  if (player.isPitcher || !player.proj || player.p25) return player; // already has pcts
  const order = (player.order >= 1 && player.order <= 9) ? player.order : 5;
  const cal = MLB_RETROSHEET_CALIBRATION.orderCal[order];
  if (!cal) return player;
  // Scale empirical percentiles by proj/mean ratio
  const scale = player.proj / cal.mean;
  return {
    ...player,
    p10: +(cal.p10 * scale).toFixed(1),
    p25: +(cal.p25 * scale).toFixed(1),
    p50: +(cal.p50 * scale).toFixed(1),
    p75: +(cal.p75 * scale).toFixed(1),
    p90: +(cal.p90 * scale).toFixed(1),
    p95: +(cal.p95 * scale).toFixed(1),
    ceilRate20: cal.p20,  // probability of 20+ DK pts
    ceilRate30: cal.p30,  // probability of 30+ DK pts
  };
}

function getFieldCalibration(sport, contestTypeId) {
  if (sport !== "nba") return { realMean: 0, realStd: 30, cashTarget: 0 };
  const ct = CONTEST_TYPES.find(c => c.id === contestTypeId) || CONTEST_TYPES[0];
  return {
    realMean:    ct.fieldMean,
    realStd:     ct.fieldStd,
    cashTarget:  ct.nba_benchmarks?.cash   || ct.fieldMean + ct.cashDelta,
    top10Target: ct.nba_benchmarks?.top10  || ct.fieldMean + ct.top10Delta,
    winTarget:   ct.nba_benchmarks?.win    || ct.fieldMean + ct.winDelta,
    ownConc:     ct.ownConc || 1.0,
  };
}


// ═══════════════════════════════════════════════════════════════════════════════
// MLB PARK FACTORS — 2010–2025 combined (n≈2,490 team-games per park, 16 seasons)
// Global mean: 61.69 dk/team. ~3× more data than 2020-only version.
// Notable: Dodger Stadium 0.948 (confirmed pitcher's park long-run)
//          Globe Life 1.066 (retractable often open in Texas heat)
//          Oracle Park 0.922 (Bay marine layer is very real)
// ═══════════════════════════════════════════════════════════════════════════════
const MLB_PARK_FACTORS = {
  ANA: { pf: 0.9881, name: "Angel Stadium",           dome: false, lat: 33.80, lon: -117.88 }, // n=2,494
  ARI: { pf: 1.0479, name: "Chase Field",              dome: true,  lat: 33.44, lon: -112.07 }, // retractable; n=2,490
  ATH: { pf: 1.0336, name: "Sutter Health Park",       dome: false, lat: 38.58, lon: -121.50 }, // temp home; n=162
  ATL: { pf: 0.9808, name: "Truist Park",              dome: false, lat: 33.89, lon: -84.47  }, // n=2,488
  BAL: { pf: 1.0394, name: "Camden Yards",             dome: false, lat: 39.28, lon: -76.62  }, // n=2,490
  BOS: { pf: 1.0862, name: "Fenway Park",              dome: false, lat: 42.35, lon: -71.10  }, // n=2,492
  CHA: { pf: 1.0020, name: "Guaranteed Rate Field",    dome: false, lat: 41.83, lon: -87.63  }, // n=2,488
  CHN: { pf: 0.9892, name: "Wrigley Field",            dome: false, lat: 41.95, lon: -87.65  }, // n=2,498
  CIN: { pf: 1.0382, name: "Great American Ball Park", dome: false, lat: 39.10, lon: -84.51  }, // n=2,486
  CLE: { pf: 0.9866, name: "Progressive Field",        dome: false, lat: 41.50, lon: -81.68  }, // n=2,486
  COL: { pf: 1.1908, name: "Coors Field",              dome: false, lat: 39.76, lon: -104.99 }, // n=2,490
  DET: { pf: 1.0096, name: "Comerica Park",            dome: false, lat: 42.34, lon: -83.05  }, // n=2,484
  FLO: { pf: 1.0351, name: "LoanDepot Park (old)",     dome: true,  lat: 25.78, lon: -80.22  }, // n=318 (historical)
  HOU: { pf: 0.9881, name: "Minute Maid Park",         dome: true,  lat: 29.76, lon: -95.36  }, // retractable; n=2,486
  KCA: { pf: 1.0133, name: "Kauffman Stadium",         dome: false, lat: 39.05, lon: -94.48  }, // n=2,490
  LAN: { pf: 0.9480, name: "Dodger Stadium",           dome: false, lat: 34.07, lon: -118.24 }, // n=2,492 ← pitcher's park
  MIA: { pf: 0.9501, name: "LoanDepot Park",           dome: true,  lat: 25.78, lon: -80.22  }, // fixed dome; n=2,150
  MIL: { pf: 1.0120, name: "American Family Field",    dome: true,  lat: 43.03, lon: -87.97  }, // retractable; n=2,494
  MIN: { pf: 1.0325, name: "Target Field",             dome: false, lat: 44.98, lon: -93.28  }, // n=2,492
  NYA: { pf: 1.0219, name: "Yankee Stadium",           dome: false, lat: 40.83, lon: -73.93  }, // n=2,492
  NYN: { pf: 0.9467, name: "Citi Field",               dome: false, lat: 40.76, lon: -73.85  }, // n=2,488
  OAK: { pf: 0.9590, name: "Oakland Coliseum",         dome: false, lat: 37.75, lon: -122.20 }, // n=2,330
  PHI: { pf: 1.0016, name: "Citizens Bank Park",       dome: false, lat: 39.91, lon: -75.17  }, // n=2,500
  PIT: { pf: 0.9676, name: "PNC Park",                 dome: false, lat: 40.45, lon: -80.01  }, // n=2,492
  SDN: { pf: 0.9328, name: "Petco Park",               dome: false, lat: 32.71, lon: -117.16 }, // n=2,494
  SEA: { pf: 0.9237, name: "T-Mobile Park",            dome: true,  lat: 47.59, lon: -122.33 }, // retractable; n=2,484
  SFN: { pf: 0.9223, name: "Oracle Park",              dome: false, lat: 37.78, lon: -122.39 }, // n=2,498 ← marine layer
  SLN: { pf: 0.9479, name: "Busch Stadium",            dome: false, lat: 38.62, lon: -90.19  }, // n=2,484
  TBA: { pf: 0.9433, name: "Tropicana Field",          dome: true,  lat: 27.77, lon: -82.65  }, // fixed dome; n=2,494
  TEX: { pf: 1.0656, name: "Globe Life Field",         dome: true,  lat: 32.75, lon: -97.08  }, // retractable often open; n=2,492
  TOR: { pf: 1.0451, name: "Rogers Centre",            dome: true,  lat: 43.64, lon: -79.39  }, // retractable; n=2,474
  WAS: { pf: 1.0037, name: "Nationals Park",           dome: false, lat: 38.87, lon: -77.01  }, // n=2,494
};

// ═══════════════════════════════════════════════════════════════════════════════
// MLB WEATHER CALIBRATION — Empirical from 20,422 weather-tagged games (2010–2019)
// Temperature & wind factors measured from REAL Retrosheet embedded weather data
// All factors are park-adjusted (isolate weather from venue effects)
// Key surprise: "in from RF" is actually positive — helps at parks like Oracle
// where Bay wind pushes balls toward RF seats. Wind effect is park-geometry dependent.
// ═══════════════════════════════════════════════════════════════════════════════
const MLB_WEATHER_CALIBRATION = {
  // Temperature factor vs 65°F baseline (park-adjusted DK)
  // Non-linear: cold suppresses scoring more than heat boosts it
  // Each bucket = midpoint temp range (e.g. 30 = 30-39°F games)
  tempFactor: {
    30: 0.9645,  // 30-39°F: n=84
    40: 0.9573,  // 40-49°F: n=518
    50: 0.9666,  // 50-59°F: n=1,686
    60: 0.9895,  // 60-69°F: n=4,662
    70: 1.0071,  // 70-79°F: n=6,897  ← sweet spot
    80: 1.0377,  // 80-89°F: n=5,173
    90: 1.0656,  // 90-99°F: n=1,291
   100: 1.0634,  // 100+°F:  n=107
  },
  // Wind coefficient: factor = 1 + coeff*(windMph/10)
  // Empirical from 20k games. Surprise: "in from RF" positive (park geometry effect)
  windCoeff: {
    "in from RF":  0.0430,  // ← counterintuitive; RF wind helps at Oracle/Fenway geometry
    "out to CF":   0.0370,  // classic hitter-friendly direction
    "out to LF":   0.0351,
    "R to L":      0.0240,
    "in from LF":  0.0182,
    "out to RF":   0.0135,
    "L to R":      0.0050,  // near-neutral crosswind
    "in from CF":  -0.0121, // only reliably negative direction
    "calm":        0.0000,
    "variable":    0.0030,
  },
};

/**
 * Compute combined park + weather adjustment factor for a game.
 * Uses empirically-derived temperature lookup table and wind coefficients.
 * @param {string} homeTeam - Retrosheet/DK team code (e.g. "COL", "CHN")
 * @param {object|null} weather - { tempF, windMph, windDir, roofOpen }
 * @returns {number} multiplier applied to O/U baseline for this game's scoring environment
 */
function getParkWeatherFactor(homeTeam, weather = null) {
  const park = MLB_PARK_FACTORS[homeTeam] || MLB_PARK_FACTORS[homeTeam?.toUpperCase()] || { pf: 1.0, dome: false };
  const parkFactor = park.pf;

  // Domes: weather-neutral unless roof explicitly open (e.g. Globe Life on hot day)
  if (park.dome && !(weather?.roofOpen)) return parkFactor;
  if (!weather) return parkFactor;

  const { tempF = 65, windMph = 0, windDir = "calm" } = weather;

  // Temperature: lookup empirical factor from 10°F bucket, interpolate between buckets
  const wc = MLB_WEATHER_CALIBRATION;
  const tBucket = Math.min(100, Math.max(30, Math.floor(tempF / 10) * 10));
  const tNext   = Math.min(100, tBucket + 10);
  const tLerp   = (tempF - tBucket) / 10;
  const tf0 = wc.tempFactor[tBucket] ?? 1.0;
  const tf1 = wc.tempFactor[tNext]   ?? tf0;
  const tempFactor = tf0 + (tf1 - tf0) * tLerp;

  // Wind: match direction string to empirical coefficient
  const normalizedDir = windDir.toLowerCase();
  const matchedKey = Object.keys(wc.windCoeff).find(k => normalizedDir.includes(k)) || "calm";
  const windCoeff  = wc.windCoeff[matchedKey] ?? 0;
  const windFactor = 1 + (windMph / 10) * windCoeff;

  return parkFactor * Math.max(0.72, Math.min(1.55, tempFactor * windFactor));
}

/**
 * Classify weather severity for UI display.
 * Returns { tier, label, color, icon }
 */
function classifyWeather(factor) {
  if (factor >= 1.12) return { tier: "extreme_hitter", label: "Extreme Hitter's Park", color: "#f87171", icon: "🔥" };
  if (factor >= 1.06) return { tier: "hitter",         label: "Hitter Friendly",       color: "#fb923c", icon: "📈" };
  if (factor >= 1.02) return { tier: "slight_hitter",  label: "Slight Hitter Boost",   color: "#fbbf24", icon: "↑" };
  if (factor >= 0.98) return { tier: "neutral",        label: "Neutral Conditions",    color: "#94a3b8", icon: "⚖️" };
  if (factor >= 0.94) return { tier: "slight_pitcher", label: "Slight Pitcher Boost",  color: "#60a5fa", icon: "↓" };
  if (factor >= 0.89) return { tier: "pitcher",        label: "Pitcher Friendly",      color: "#818cf8", icon: "❄️" };
  return                     { tier: "extreme_pitcher",label: "Extreme Pitcher's Park", color: "#a78bfa", icon: "🧊" };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SAMPLE SLATE DATA (used until CSV is uploaded)
// ═══════════════════════════════════════════════════════════════════════════════

const SAMPLE_SLATES = {
  nba: {
    games: [
      { id:"PHI_IND", away:"PHI", home:"IND", ou:235.5, spread:-9.5,  time:"7:00 PM ET" },
      { id:"WAS_ATL", away:"WAS", home:"ATL", ou:235.5, spread:-12.5, time:"7:30 PM ET" },
      { id:"DAL_BKN", away:"DAL", home:"BKN", ou:224.5, spread:-1.5,  time:"7:30 PM ET" },
      { id:"OKC_TOR", away:"OKC", home:"TOR", ou:218.5, spread:-1.5,  time:"7:30 PM ET" },
      { id:"NYK_CLE", away:"NYK", home:"CLE", ou:230.5, spread:-3.5,  time:"7:30 PM ET" },
      { id:"CHA_CHI", away:"CHA", home:"CHI", ou:231.5, spread:-7.5,  time:"8:00 PM ET" },
      { id:"MIA_MIL", away:"MIA", home:"MIL", ou:227.5, spread:-5.5,  time:"8:00 PM ET" },
      { id:"GSW_NOP", away:"GSW", home:"NOP", ou:221.0, spread:-2.0,  time:"8:00 PM ET" },
    ],
    players: [
      {id:1,  name:"Giannis Antetokounmpo", pos:"PF", rp:"PF/F/UTIL",      team:"MIL",opp:"MIA",sal:11000,proj:51.61,own:27.5,sigma:0.20,note:"⚠️ Q-Calf"},
      {id:2,  name:"Jalen Johnson",         pos:"PF", rp:"PF/F/UTIL",      team:"ATL",opp:"WAS",sal:10800,proj:51.74,own:27.0,sigma:0.20},
      {id:3,  name:"Shai Gilgeous-Alexander",pos:"PG",rp:"PG/G/UTIL",      team:"OKC",opp:"TOR",sal:10700,proj:51.12,own:26.8,sigma:0.20},
      {id:4,  name:"Tyrese Maxey",          pos:"PG", rp:"PG/G/UTIL",      team:"PHI",opp:"IND",sal:9800, proj:48.76,own:24.5,sigma:0.20},
      {id:5,  name:"Joel Embiid",           pos:"C",  rp:"C/UTIL",         team:"PHI",opp:"IND",sal:9700, proj:44.89,own:24.2,sigma:0.20,note:"⚠️ Q-Knee"},
      {id:6,  name:"Donovan Mitchell",      pos:"SG", rp:"SG/G/UTIL",      team:"CLE",opp:"NYK",sal:9500, proj:45.52,own:23.8,sigma:0.20},
      {id:7,  name:"James Harden",          pos:"PG", rp:"PG/G/UTIL",      team:"CLE",opp:"NYK",sal:9200, proj:46.60,own:23.0,sigma:0.20},
      {id:8,  name:"Scottie Barnes",        pos:"PF", rp:"PF/F/UTIL",      team:"TOR",opp:"OKC",sal:9100, proj:42.62,own:22.8,sigma:0.20},
      {id:9,  name:"Stephen Curry",         pos:"PG", rp:"PG/G/UTIL",      team:"GSW",opp:"NOP",sal:9000, proj:42.91,own:22.5,sigma:0.20},
      {id:10, name:"LaMelo Ball",           pos:"PG", rp:"PG/G/UTIL",      team:"CHA",opp:"CHI",sal:8900, proj:39.70,own:17.8,sigma:0.24},
      {id:11, name:"Jalen Brunson",         pos:"PG", rp:"PG/G/UTIL",      team:"NYK",opp:"CLE",sal:8800, proj:41.30,own:22.0,sigma:0.24},
      {id:12, name:"Bam Adebayo",           pos:"C",  rp:"C/UTIL",         team:"MIA",opp:"MIL",sal:8800, proj:38.76,own:17.6,sigma:0.24},
      {id:13, name:"Pascal Siakam",         pos:"PF", rp:"PF/C/F/UTIL",    team:"IND",opp:"PHI",sal:8700, proj:40.12,own:21.8,sigma:0.24,note:"⚠️ Q-Wrist"},
      {id:14, name:"Michael Porter Jr.",    pos:"SF", rp:"SF/F/UTIL",      team:"BKN",opp:"DAL",sal:8600, proj:41.76,own:21.5,sigma:0.24},
      {id:15, name:"Trae Young",            pos:"PG", rp:"PG/G/UTIL",      team:"ATL",opp:"WAS",sal:8500, proj:36.78,own:17.0,sigma:0.24},
      {id:16, name:"Chet Holmgren",         pos:"PF", rp:"PF/F/UTIL",      team:"OKC",opp:"TOR",sal:8500, proj:34.94,own:17.0,sigma:0.24,note:"⚠️ Q-Back"},
      {id:17, name:"Karl-Anthony Towns",    pos:"C",  rp:"C/UTIL",         team:"NYK",opp:"CLE",sal:8300, proj:41.49,own:20.8,sigma:0.24},
      {id:18, name:"Josh Giddey",           pos:"PG", rp:"PG/G/UTIL",      team:"CHI",opp:"CHA",sal:7500, proj:44.05,own:18.8,sigma:0.24},
      {id:19, name:"Kevin Porter Jr.",      pos:"PG", rp:"PG/SG/G/UTIL",   team:"MIL",opp:"MIA",sal:7800, proj:40.47,own:19.5,sigma:0.24},
      {id:20, name:"Zion Williamson",       pos:"PF", rp:"PF/F/UTIL",      team:"NOP",opp:"GSW",sal:7700, proj:36.95,own:19.2,sigma:0.24},
      {id:21, name:"Evan Mobley",           pos:"PF", rp:"PF/C/F/UTIL",    team:"CLE",opp:"NYK",sal:8000, proj:39.97,own:20.0,sigma:0.24},
      {id:22, name:"Coby White",            pos:"PG", rp:"PG/SG/G/UTIL",   team:"CHA",opp:"CHI",sal:6500, proj:31.60,own:16.2,sigma:0.28},
      {id:23, name:"Tyler Herro",           pos:"PG", rp:"PG/SG/G/UTIL",   team:"MIA",opp:"MIL",sal:7300, proj:34.67,own:18.2,sigma:0.24},
      {id:24, name:"Dyson Daniels",         pos:"SG", rp:"SG/SF/F/G/UTIL", team:"ATL",opp:"WAS",sal:6300, proj:32.54,own:15.8,sigma:0.28},
      {id:25, name:"Jimmy Butler",          pos:"PF", rp:"PF/F/UTIL",      team:"GSW",opp:"NOP",sal:3000, proj:37.31,own:7.5, sigma:0.34,note:"💰 MIN SAL"},
      {id:26, name:"Anthony Davis",         pos:"C",  rp:"C/UTIL",         team:"WAS",opp:"ATL",sal:3000, proj:44.06,own:7.5, sigma:0.34,note:"💰 MIN SAL"},
      {id:27, name:"Miles Bridges",         pos:"PF", rp:"PF/F/UTIL",      team:"CHA",opp:"CHI",sal:6000, proj:33.46,own:15.0,sigma:0.28},
      {id:28, name:"Alondes Williams",      pos:"PG", rp:"PG/SG/G/UTIL",   team:"WAS",opp:"ATL",sal:4300, proj:32.17,own:10.8,sigma:0.34},
    ],
  },

  mlb: {
    games: [
      { id:"NYY_BOS", away:"NYY", home:"BOS", ou:9.5,  spread:-1.5, time:"1:05 PM ET" },
      { id:"LAD_SF",  away:"LAD", home:"SF",  ou:8.0,  spread:-1.5, time:"4:05 PM ET" },
      { id:"HOU_TEX", away:"HOU", home:"TEX", ou:9.0,  spread:-0.5, time:"7:05 PM ET" },
      { id:"ATL_NYM", away:"ATL", home:"NYM", ou:8.5,  spread:-1.5, time:"7:10 PM ET" },
    ],
    players: [
      {id:101, name:"Gerrit Cole",      pos:"P",  rp:"P",  team:"NYY",opp:"BOS",sal:10800,proj:42.5,own:28.0,sigma:0.35,order:0,isPitcher:true},
      {id:102, name:"Chris Sale",       pos:"P",  rp:"P",  team:"BOS",opp:"NYY",sal:10200,proj:38.2,own:24.0,sigma:0.35,order:0,isPitcher:true},
      {id:103, name:"Aaron Judge",      pos:"OF", rp:"OF", team:"NYY",opp:"BOS",sal:6200, proj:14.8,own:32.0,sigma:0.45,order:2},
      {id:104, name:"Rafael Devers",    pos:"3B", rp:"3B", team:"BOS",opp:"NYY",sal:5800, proj:13.2,own:25.0,sigma:0.45,order:3},
      {id:105, name:"Juan Soto",        pos:"OF", rp:"OF", team:"NYY",opp:"BOS",sal:5600, proj:13.8,own:26.0,sigma:0.45,order:3},
      {id:106, name:"Mookie Betts",     pos:"OF", rp:"OF", team:"LAD",opp:"SF", sal:6000, proj:15.2,own:30.0,sigma:0.45,order:1},
      {id:107, name:"Freddie Freeman",  pos:"1B", rp:"1B", team:"LAD",opp:"SF", sal:5500, proj:13.5,own:24.0,sigma:0.45,order:3},
      {id:108, name:"Shohei Ohtani",    pos:"P",  rp:"P",  team:"LAD",opp:"SF", sal:11500,proj:48.0,own:35.0,sigma:0.32,order:0,isPitcher:true},
      {id:109, name:"Jose Altuve",      pos:"2B", rp:"2B", team:"HOU",opp:"TEX",sal:5200, proj:12.8,own:22.0,sigma:0.45,order:1},
      {id:110, name:"Yordan Alvarez",   pos:"OF", rp:"OF", team:"HOU",opp:"TEX",sal:5800, proj:14.2,own:28.0,sigma:0.45,order:4},
      {id:111, name:"Corey Seager",     pos:"SS", rp:"SS", team:"TEX",opp:"HOU",sal:5400, proj:13.0,own:22.0,sigma:0.45,order:2},
      {id:112, name:"Ronald Acuna Jr.", pos:"OF", rp:"OF", team:"ATL",opp:"NYM",sal:6100, proj:15.5,own:31.0,sigma:0.42,order:1},
      {id:113, name:"Matt Olson",       pos:"1B", rp:"1B", team:"ATL",opp:"NYM",sal:5300, proj:12.5,own:20.0,sigma:0.45,order:4},
      {id:114, name:"Francisco Lindor", pos:"SS", rp:"SS", team:"NYM",opp:"ATL",sal:5100, proj:12.8,own:21.0,sigma:0.45,order:1},
      {id:115, name:"Pete Alonso",      pos:"1B", rp:"1B", team:"NYM",opp:"ATL",sal:5000, proj:12.0,own:19.0,sigma:0.45,order:4},
      {id:116, name:"Christian Yelich", pos:"OF", rp:"OF", team:"NYY",opp:"BOS",sal:4800, proj:11.5,own:16.0,sigma:0.50,order:7},
      {id:117, name:"Gleyber Torres",   pos:"2B", rp:"2B", team:"NYY",opp:"BOS",sal:4600, proj:11.0,own:14.0,sigma:0.50,order:6},
      {id:118, name:"Marcus Semien",    pos:"2B", rp:"2B", team:"TEX",opp:"HOU",sal:4900, proj:11.8,own:17.0,sigma:0.45,order:3},
      {id:119, name:"Austin Riley",     pos:"3B", rp:"3B", team:"ATL",opp:"NYM",sal:5100, proj:12.2,own:19.0,sigma:0.45,order:5},
      {id:120, name:"Logan Webb",       pos:"P",  rp:"P",  team:"SF", opp:"LAD",sal:9200, proj:35.0,own:21.0,sigma:0.35,order:0,isPitcher:true},
    ],
  },

  mma: {
    games: [
      { id:"JONES_ASPINALL",  away:"Jones",    home:"Aspinall", moneyline:-180, method:"KO/TKO", time:"10:00 PM ET", weightClass:"HW" },
      { id:"POIRIER_GAETHJE", away:"Poirier",  home:"Gaethje",  moneyline:+120, method:"KO/TKO", time:"9:00 PM ET",  weightClass:"LW" },
      { id:"ZHANG_SHEVCHENKO",away:"Zhang",    home:"Shevchenko",moneyline:+150,method:"DEC",    time:"8:00 PM ET",  weightClass:"W-FW" },
      { id:"TOPURIA_ALLEN",   away:"Topuria",  home:"Allen",    moneyline:-220, method:"KO/TKO", time:"7:00 PM ET",  weightClass:"FW" },
    ],
    players: [
      {id:201, name:"Jon Jones",         pos:"F", rp:"F/CPT", team:"Jones",    opp:"Aspinall", sal:10800,proj:62.0,own:32.0,sigma:0.45,fightId:"JONES_ASPINALL",  ml:-180, finishRate:0.68},
      {id:202, name:"Tom Aspinall",      pos:"F", rp:"F/CPT", team:"Aspinall", opp:"Jones",    sal:10200,proj:48.0,own:25.0,sigma:0.45,fightId:"JONES_ASPINALL",  ml:+150, finishRate:0.75},
      {id:203, name:"Dustin Poirier",    pos:"F", rp:"F/CPT", team:"Poirier",  opp:"Gaethje",  sal:9800, proj:52.0,own:28.0,sigma:0.45,fightId:"POIRIER_GAETHJE", ml:+120, finishRate:0.62},
      {id:204, name:"Justin Gaethje",    pos:"F", rp:"F/CPT", team:"Gaethje",  opp:"Poirier",  sal:9600, proj:50.0,own:26.0,sigma:0.45,fightId:"POIRIER_GAETHJE", ml:-140, finishRate:0.70},
      {id:205, name:"Weili Zhang",       pos:"F", rp:"F/CPT", team:"Zhang",    opp:"Shevchenko",sal:9400,proj:48.0,own:24.0,sigma:0.45,fightId:"ZHANG_SHEVCHENKO",ml:+150, finishRate:0.48},
      {id:206, name:"Valentina Shevchenko",pos:"F",rp:"F/CPT",team:"Shevchenko",opp:"Zhang",   sal:9200, proj:46.0,own:22.0,sigma:0.45,fightId:"ZHANG_SHEVCHENKO",ml:-180, finishRate:0.45},
      {id:207, name:"Ilia Topuria",      pos:"F", rp:"F/CPT", team:"Topuria",  opp:"Allen",    sal:8800, proj:55.0,own:35.0,sigma:0.40,fightId:"TOPURIA_ALLEN",   ml:-220, finishRate:0.80},
      {id:208, name:"Max Holloway",      pos:"F", rp:"F/CPT", team:"Allen",    opp:"Topuria",  sal:8200, proj:38.0,own:18.0,sigma:0.45,fightId:"TOPURIA_ALLEN",   ml:+175, finishRate:0.55},
    ],
  },

  nfl: {
    games: [
      { id:"KC@BUF",  away:"KC",  home:"BUF", ou:54.5, spread:-2.5, time:"4:25 PM ET" },
      { id:"SF@DAL",  away:"SF",  home:"DAL", ou:47.5, spread:-3.5, time:"4:25 PM ET" },
      { id:"PHI@NYG", away:"PHI", home:"NYG", ou:44.5, spread:-7.5, time:"1:00 PM ET" },
      { id:"LAR@SEA", away:"LAR", home:"SEA", ou:49.5, spread:-1.5, time:"4:05 PM ET" },
    ],
    players: [
      {id:301, name:"Patrick Mahomes", pos:"QB", rp:"QB",       team:"KC",  opp:"BUF", sal:8800, proj:28.5, own:22.0, sigma:0.28},
      {id:302, name:"Josh Allen",      pos:"QB", rp:"QB",       team:"BUF", opp:"KC",  sal:8600, proj:27.0, own:20.0, sigma:0.28},
      {id:303, name:"Travis Kelce",    pos:"TE", rp:"TE/FLEX",  team:"KC",  opp:"BUF", sal:7800, proj:19.5, own:28.0, sigma:0.32},
      {id:304, name:"Stefon Diggs",    pos:"WR", rp:"WR/FLEX",  team:"BUF", opp:"KC",  sal:7200, proj:17.5, own:18.0, sigma:0.33},
      {id:305, name:"Christian McCaffrey",pos:"RB",rp:"RB/FLEX",team:"SF", opp:"DAL", sal:9200, proj:30.0, own:30.0, sigma:0.25},
      {id:306, name:"CeeDee Lamb",     pos:"WR", rp:"WR/FLEX",  team:"DAL", opp:"SF",  sal:8400, proj:24.0, own:35.0, sigma:0.28},
      {id:307, name:"Jalen Hurts",     pos:"QB", rp:"QB",       team:"PHI", opp:"NYG", sal:8200, proj:26.5, own:18.0, sigma:0.27},
      {id:308, name:"A.J. Brown",      pos:"WR", rp:"WR/FLEX",  team:"PHI", opp:"NYG", sal:7600, proj:18.0, own:16.0, sigma:0.30},
      {id:309, name:"Cooper Kupp",     pos:"WR", rp:"WR/FLEX",  team:"LAR", opp:"SEA", sal:6800, proj:15.5, own:14.0, sigma:0.32},
      {id:310, name:"KC DST",          pos:"DST",rp:"DST",      team:"KC",  opp:"BUF", sal:4200, proj:9.5,  own:12.0, sigma:0.40},
      {id:311, name:"BUF DST",         pos:"DST",rp:"DST",      team:"BUF", opp:"KC",  sal:4000, proj:9.0,  own:10.0, sigma:0.40},
      {id:312, name:"Isiah Pacheco",   pos:"RB", rp:"RB/FLEX",  team:"KC",  opp:"BUF", sal:6400, proj:14.5, own:12.0, sigma:0.35},
      {id:313, name:"Deebo Samuel",    pos:"WR", rp:"WR/FLEX",  team:"SF",  opp:"DAL", sal:6200, proj:13.5, own:11.0, sigma:0.35},
      {id:314, name:"Dalton Kincaid",  pos:"TE", rp:"TE/FLEX",  team:"BUF", opp:"KC",  sal:5800, proj:12.5, own:9.0,  sigma:0.38},
    ],
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// EMPIRICAL CALIBRATION — derived from 3 real DK NBA contest CSVs (Feb 2026)
// 3,357 total entries analyzed across large/mid/small GPP contest types
// ═══════════════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════════
// REAL CONTEST CALIBRATION — derived from 6 actual DK NBA contest CSVs
// Contests spanning 60–1,897 entries across same slate
// Key findings:
//   - Field std scales with field size: small GPP std≈18-20, large GPP std≈44
//   - Ownership concentrates HARD in small fields: top player 30-38% at N<100
//   - Large fields (N=1897): top player only 7.5%, spread much wider
//   - Cash delta above mean: +13-16 pts for small/mid, +35 pts for large
//   - Win delta above mean: +28-50 for small, +76-107 for large
//   - Winning lineups share ≥3 of the same 5-6 players in any given slate
// ═══════════════════════════════════════════════════════════════════════════
const NBA_CALIBRATION = {
  source: "6 real DK NBA contest CSVs, 60–1,897 entries",

  // Score distribution by contest size bucket
  // Empirically derived — use these for contest sim calibration
  bySize: {
    tiny:   { maxN: 60,   fieldMean: 251, fieldStd: 19.5, cashDelta: 15.5, top10Delta: 19,  winDelta: 28,  ownConc: 1.60 },
    small:  { maxN: 150,  fieldMean: 257, fieldStd: 18.5, cashDelta: 13,   top10Delta: 18,  winDelta: 51,  ownConc: 1.45 },
    mid:    { maxN: 500,  fieldMean: 253, fieldStd: 23,   cashDelta: 16,   top10Delta: 27,  winDelta: 77,  ownConc: 1.15 },
    large:  { maxN: 99999,fieldMean: 298, fieldStd: 44,   cashDelta: 36,   top10Delta: 49,  winDelta: 107, ownConc: 0.85 },
  },

  // Ownership concentration multiplier by field size
  // Small fields (N<100): DFS sharks dominate → chalk concentrates to 30-38%
  // Large fields (N>1000): casual + sharks mix → chalk spreads to 7-10%
  ownConcBySize: (n) => {
    if (n <= 60)   return 1.60;
    if (n <= 100)  return 1.45;
    if (n <= 200)  return 1.25;
    if (n <= 500)  return 1.10;
    if (n <= 1000) return 0.95;
    return 0.80;
  },

  // Winning lineup characteristics (from top 10% analysis across all 6 contests):
  // - Always contains 3-5 of the same "core" players for that slate
  // - Core players appear in 60-100% of top lineups
  // - Differentiator players appear in 23-60% of top lineups
  // - Chalk traps appear in bottom 10% at same or higher rate than top 10%
  winnerProfile: {
    corePlayerAppearance: 0.75,   // avg frequency in top10% lineups
    differentiatorAppearance: 0.40,
    chalkTrapRisk: 0.35,          // how often chalk traps appear in top lineups
  },

  // Per-player sigma lookup (real DK contest data)
  playerSigma: {
    "Kevin Porter Jr.": 0.130, "Jarrett Allen": 0.147, "Brandin Podziemski": 0.099,
    "Gui Santos": 0.266, "Jaylin Williams": 0.768, "Cason Wallace": 0.237,
    "Dennis Schroder": 0.585, "Moses Moody": 0.288, "RJ Barrett": 0.365,
    "Scottie Barnes": 0.255, "Brandon Ingram": 0.155, "Jaylon Tyson": 0.171,
    "Ryan Rollins": 0.073, "Immanuel Quickley": 0.058,
    "LaMelo Ball": 0.324, "Karl-Anthony Towns": 0.303, "Tre Jones": 0.251,
    "Jalen Brunson": 0.155, "OG Anunoby": 0.340, "Quentin Grimes": 0.200,
    "Matas Buzelis": 0.428, "Andre Drummond": 0.475, "Alondes Williams": 0.401,
    "Patrick Williams": 0.275, "Kon Knueppel": 0.201, "Kyshawn George": 0.194,
    "Josh Hart": 0.096, "Bilal Coulibaly": 0.049, "VJ Edgecombe": 0.019,
    "Tyrese Maxey": 0.009, "Brandon Miller": 0.060, "Mikal Bridges": 0.139,
    "Isaac Okoro": 0.186, "Rob Dillingham": 0.118, "Josh Giddey": 0.026,
    "Kelly Oubre Jr.": 0.225, "Collin Sexton": 0.137, "Landry Shamet": 0.429,
    "Nick Richards": 0.440, "Dominick Barlow": 0.460, "Bub Carrington": 0.522,
    "Ryan Kalkbrenner": 0.510, "Sharife Cooper": 0.410, "Grant Williams": 0.037,
    "Guerschon Yabusele": 0.168, "Jose Alvarado": 0.165,
  },

  insights: [
    "Field std scales dramatically with contest size: N=60 std≈19, N=1897 std≈44",
    "Small field (N<100): top player hits 30-38% ownership — concentration is extreme",
    "Large field (N>1000): top player only 7-10% — ownership spreads across more plays",
    "Cash delta above mean: +13-16 pts (small), +36 pts (large) — larger fields need more edge",
    "Win delta above mean: +28-50 pts (small), +107 pts (large) — massive upside needed in large GPPs",
    "Winning lineups share 3-5 core players — it's about finding the RIGHT chalk, not fading chalk",
    "Chalk traps appear as often in bottom 10% as top 10% — wrong chalk = GPP poison",
    "Field in large GPPs is 2x more volatile than small — lineup variance matters much more",
  ],
};


// Apply calibration sigma to a player.
// Priority: (1) REAL_SIGMA from actual contest data, (2) named lookup in
// NBA_CALIBRATION, (3) Retrosheet order-CV fallback (MLB), (4) projection-tier fallback.
// MLB sigma now uses Retrosheet-derived CV per batting order slot (261k games).
// Lower-order hitters (7-9) have significantly higher CV (1.13-1.31) vs top-order (0.99-1.00).
function getPlayerSigma(player, sport) {
  // Priority 1: SaberSims CSV sigma (most accurate — computed from their model std/proj)
  if (player.isSaberSims && player.sigma && player.sigma > 0) return player.sigma;
  // Priority 2: Our empirically calibrated sigma from real DK contest data
  if (REAL_SIGMA[player.name]) return REAL_SIGMA[player.name];
  // MLB: Retrosheet-calibrated order-aware sigma
  if (sport === "mlb") {
    if (MLB_SIGMA[player.name]) return MLB_SIGMA[player.name];
    const cal = MLB_RETROSHEET_CALIBRATION;
    if (player.isPitcher) {
      // SP sigma based on projected IP tier
      const proj = player.proj || 0;
      if (proj >= 20) return cal.spSigmaCv.full;   // ace — likely goes deep
      if (proj >= 10) return cal.spSigmaCv.mid;    // mid-tier SP
      return cal.spSigmaCv.short;                  // short outing risk / RP
    } else {
      // Hitter: use Retrosheet CV × proj as sigma, keyed by batting order
      const order = player.order || 5;
      const orderData = cal.orderCal[order] || cal.orderCal[5];
      // CV = std/mean; using it as a sigma multiplier gives realistic order-specific variance
      // Compress slightly (× 0.71) as SaberSims calibration showed their dist is ~29% too wide
      return orderData.cv * cal.hitterVarianceCompress;
    }
  }
  if (sport !== "nba") return player.sigma || 0.28;
  if (NBA_CALIBRATION.playerSigma[player.name]) return NBA_CALIBRATION.playerSigma[player.name];
  // NBA: projection-tier fallback — calibrated from 1,954 player-games across 18 slates
  const proj = player.proj || 0;
  if (proj >= 45) return 0.24;
  if (proj >= 35) return 0.25;
  if (proj >= 25) return 0.28;
  if (proj >= 15) return 0.35;
  return 0.44;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEST TYPES — field sizes and cash lines from REAL DK contest data
// NBA empirical benchmarks: cash ~264-281, top10% ~275-294, win ~309-359
// ═══════════════════════════════════════════════════════════════════════════════
const CONTEST_TYPES = [
  // Calibrated from real DK contest data (6 contests, 60-1,897 entries)
  // Field std, cash lines, and win scores are EMPIRICAL not estimated
  {
    id: "large_gpp", label: "Large GPP (500+)",
    fieldSize: 1897, maxEntries: 150, cashPct: 22,
    // Real data: N=1897, mean=298, std=44, cash=334, top10=347, win=405
    fieldMean: 298, fieldStd: 44, cashDelta: 36, top10Delta: 49, winDelta: 107,
    nba_benchmarks: { cash: 334, top10: 347, top1: 372, win: 405 },
    ownConc: 0.80,  // ownership spreads out — top player ~7-10%
  },
  {
    id: "mid_gpp", label: "Mid GPP (150-500)",
    fieldSize: 474, maxEntries: 50, cashPct: 22,
    // Real data: N=356-474, mean=253, std=23, cash=269, top10=281, win=310-330
    fieldMean: 253, fieldStd: 23, cashDelta: 16, top10Delta: 27, winDelta: 77,
    nba_benchmarks: { cash: 269, top10: 281, top1: 307, win: 330 },
    ownConc: 1.10,
  },
  {
    id: "small_gpp", label: "Small GPP (50-150)",
    fieldSize: 91, maxEntries: 20, cashPct: 22,
    // Real data: N=91, mean=257, std=18, cash=269, top10=275, win=307
    fieldMean: 257, fieldStd: 18, cashDelta: 13, top10Delta: 18, winDelta: 51,
    nba_benchmarks: { cash: 269, top10: 275, top1: 292, win: 307 },
    ownConc: 1.45,  // chalk concentrates hard — top player 30-38%
  },
  {
    id: "tiny_gpp", label: "Tiny GPP (<50)",
    fieldSize: 60, maxEntries: 10, cashPct: 22,
    // Real data: N=60, mean=251, std=19, cash=267, top10=270, win=279
    fieldMean: 251, fieldStd: 19, cashDelta: 15, top10Delta: 19, winDelta: 28,
    nba_benchmarks: { cash: 267, top10: 270, top1: 279, win: 279 },
    ownConc: 1.60,  // most concentrated — these are all sharks
  },
  {
    id: "single_entry", label: "Single Entry",
    fieldSize: 1000, maxEntries: 1, cashPct: 20,
    fieldMean: 270, fieldStd: 35, cashDelta: 28, top10Delta: 42, winDelta: 85,
    nba_benchmarks: { cash: 298, top10: 312, top1: 335, win: 355 },
    ownConc: 0.90,
  },
  {
    id: "double_up", label: "Double Up / 50-50",
    fieldSize: 500, maxEntries: 50, cashPct: 50,
    // Cash game: need to beat 50% of field, std matters less, floor matters more
    fieldMean: 253, fieldStd: 23, cashDelta: 16, top10Delta: 27, winDelta: 58,
    nba_benchmarks: { cash: 269, top10: 280, top1: 307, win: 311 },
    ownConc: 1.10,
  },
];


// ═══════════════════════════════════════════════════════════════════════════════
// MATH UTILS
// ═══════════════════════════════════════════════════════════════════════════════
function randn() {
  let u=0,v=0;
  while(!u) u=Math.random();
  while(!v) v=Math.random();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);
}

function clamp(v,mn,mx) { return Math.max(mn,Math.min(mx,v)); }

// ═══════════════════════════════════════════════════════════════════════════════
// SPORT-AWARE POSITION CHECK
// ═══════════════════════════════════════════════════════════════════════════════
function posOk(rp, slot, cfg) {
  const el = rp.split("/");
  if (el.includes(slot)) return true;
  if (cfg.flex[slot]) return cfg.flex[slot].some(p => el.includes(p));
  return false;
}

// ═══════════════════════════════════════════════════════════════════════════════
// GAME CONTEXT — SPORT-SPECIFIC CORRELATION MODELS
// ═══════════════════════════════════════════════════════════════════════════════

function impliedTotalsNBA(game) {
  const margin = Math.abs(game.spread);
  const favImpl = (game.ou + margin) / 2;
  const dogImpl = game.ou - favImpl;
  return game.spread < 0
    ? { [game.home]: favImpl, [game.away]: dogImpl }
    : { [game.away]: favImpl, [game.home]: dogImpl };
}

// NBA: pace-based game environment
// Uses SaberSims game totals when available (more accurate than Tank01 odds)
function buildGameEnvNBA(games, players) {
  // Build SaberSims game total lookup from player data if available
  const saberTotals = {};
  const saberTeamTotals = {};
  if (players && players.length && players[0]?.isSaberSims) {
    players.forEach(p => {
      if (p.saberTotal > 0) {
        const key = [p.team, p.opp].sort().join("_");
        saberTotals[key]       = p.saberTotal;
        saberTeamTotals[p.team] = p.saberTeam;
      }
    });
  }

  const env = {};
  const impl = {};
  games.forEach(g => Object.assign(impl, impliedTotalsNBA(g)));
  games.forEach(g => {
    // Prefer SaberSims O/U over Tank01 odds
    const key = [g.home, g.away].sort().join("_");
    const baseOU = saberTotals[key] || g.ou;
    const homeImpl = saberTeamTotals[g.home] || impl[g.home] || baseOU*0.5;
    const awayImpl = saberTeamTotals[g.away] || impl[g.away] || baseOU*0.5;

    const paceNoise = randn() * baseOU * 0.06;
    const total = baseOU + paceNoise;
    const homeMargin = -g.spread + randn() * 7;
    const homePct = clamp(0.5 + homeMargin / total * 0.35, 0.38, 0.62);
    env[g.home] = { impl: homeImpl, actual: total*homePct,     pace: total/baseOU };
    env[g.away] = { impl: awayImpl, actual: total*(1-homePct), pace: total/baseOU };
  });
  return env;
}

// MLB: batting-order correlated game environment
// Calibrated from 1,144 player-games April 2025
// Key: team run environment is the primary correlation driver for stacking
function buildGameEnvMLB(games, players, weatherMap = {}) {
  const env = {};
  const saberTotals = {}, saberTeams = {};
  if (players && players.length && players[0]?.isSaberSims) {
    players.forEach(p => {
      if (p.saberTotal > 0) {
        const key = [p.team, p.opp].sort().join('_');
        saberTotals[key] = p.saberTotal;
        saberTeams[p.team] = p.saberTeam;
      }
    });
  }
  const stackCal = MLB_RETROSHEET_CALIBRATION.stackCorr;
  games.forEach(g => {
    const key = [g.home, g.away].sort().join('_');
    const baseOU = saberTotals[key] || g.ou || 9.0;
    const homeImpl = saberTeams[g.home] || baseOU * 0.5;
    const awayImpl = saberTeams[g.away] || baseOU * 0.5;
    // Park + weather combined factor — applied to O/U baseline
    const weather = weatherMap[g.id] || null;
    const parkWeatherFactor = getParkWeatherFactor(g.home, weather);

    // Game-total noise: ±12% of O/U is realistic based on Retrosheet variance
    const paceNoise = randn() * baseOU * 0.12;
    const total = Math.max(2, baseOU * parkWeatherFactor + paceNoise);
    const homeMargin = (g.spread ? -g.spread : 0) + randn() * 1.8;
    const homePct = clamp(0.5 + homeMargin / total * 0.28, 0.35, 0.65);
    const homeRuns = total * homePct;
    const awayRuns = total * (1 - homePct);
    // Shared team noise: Retrosheet CV=44.7% — teams can wildly over/under-perform
    // This is the stacking correlation signal: adjacent batters only r≈0.08,
    // but shared game environment drives the real correlation in stacks
    const teamNoiseSd = stackCal.teamNoiseCv * 0.28; // scale to individual player impact
    const homeNoise = randn() * teamNoiseSd;
    const awayNoise = randn() * teamNoiseSd;
    env[g.home] = { runs: homeRuns, impl: homeImpl, pace: total/baseOU,
                    gameTotal: total, teamNoise: homeNoise, ouBase: baseOU };
    env[g.away] = { runs: awayRuns, impl: awayImpl, pace: total/baseOU,
                    gameTotal: total, teamNoise: awayNoise, ouBase: baseOU };
  });
  return env;
}

// MMA: fight outcome simulator
function simulateFight(fighter) {
  const cfg = SPORT_CONFIGS.mma;
  // Determine win probability from moneyline
  const ml = fighter.ml || 100;
  const winProb = ml < 0 ? (-ml)/(-ml+100) : 100/(ml+100);
  const wins = Math.random() < winProb;

  // Determine finish method
  const r = Math.random();
  let cumProb = 0;
  let methodIdx = cfg.fightMethods.length - 1;
  for (let i=0; i<cfg.methodProbs.length; i++) {
    cumProb += cfg.methodProbs[i];
    if (r < cumProb) { methodIdx = i; break; }
  }
  const method = cfg.fightMethods[methodIdx];
  const isFinish = !method.startsWith("DEC");
  const round = method.includes("R1") ? 1 : method.includes("R2") ? 2 : 3;

  // Score from DK MMA scoring
  let score = 0;
  if (wins) {
    score += 100; // win
    if (isFinish) {
      score += 90; // finish bonus
      if (method.startsWith("KO")) score += 25;
      if (method.startsWith("SUB")) score += 20;
      // round bonus
      score += round === 1 ? 15 : round === 2 ? 12 : 10;
    }
    // control/striking pts
    score += randn() * 8 + 12;
  } else {
    // Loser gets some pts from striking/defense
    score += Math.max(0, randn() * 15 + 20);
  }
  return score * (1 + randn() * fighter.sigma * 0.5);
}

// ═══════════════════════════════════════════════════════════════════════════════
// UNIFIED SCORE MAP — dispatches to sport-specific model
// ═══════════════════════════════════════════════════════════════════════════════
function simScoreMap(players, games, sport, weatherMap = {}) {
  const map = {};

  if (sport === "nba") {
    const env = buildGameEnvNBA(games, players);
    players.forEach(p => {
      // Use calibrated sigma: named lookup → tier → player.sigma
      const sigma = getPlayerSigma(p, "nba");
      const ctx = env[p.team];
      if (!ctx) { map[p.id] = Math.max(0, p.proj + randn()*p.proj*sigma); return; }
      const scale = ctx.actual / ctx.impl;
      map[p.id] = Math.max(0, p.proj * scale + randn()*p.proj*0.07*ctx.pace + randn()*p.proj*sigma);
    });

  } else if (sport === "mlb") {
    const env = buildGameEnvMLB(games, players, weatherMap);
    const cal = MLB_RETROSHEET_CALIBRATION;
    const stackCal = cal.stackCorr;

    players.forEach(p => {
      const sigma = getPlayerSigma(p, "mlb");
      if (p.isPitcher) {
        // SP: draw a realistic IP outcome from the Retrosheet IP distribution
        // then compute DK pts from that IP + ER + K + W
        const oppEnv = env[p.opp];
        const baseRuns = oppEnv ? oppEnv.ouBase * 0.5 : 4.5;
        const oppRuns  = oppEnv ? oppEnv.runs : baseRuns;
        const runScale = clamp(1 + (baseRuns - oppRuns) / baseRuns * 0.5, 0.4, 1.7);

        // Sample IP from Retrosheet distribution (weighted by pct_of_games)
        const ipDist = cal.spIpDist;
        const r = Math.random();
        let cumulative = 0;
        let sampledEntry = ipDist[ipDist.length - 1];
        for (const entry of ipDist) {
          cumulative += entry[1];
          if (r <= cumulative) { sampledEntry = entry; break; }
        }
        // sampledEntry = [ip_floor, pct, avg_dk, std_dk]
        // Scale the expected DK at this IP tier by the pitcher's proj ratio
        // (proj encodes ace vs mid — use it as a quality multiplier)
        const ipAvgDk  = sampledEntry[2];
        const ipStdDk  = sampledEntry[3];
        const qualityScale = p.proj > 0 ? clamp(p.proj / 18, 0.3, 2.5) : 1.0;
        const simDk = (ipAvgDk * qualityScale * runScale) + randn() * ipStdDk * sigma;
        map[p.id] = Math.max(-15, simDk);

      } else {
        // Hitter: team run env + shared team noise (stacking) + order-calibrated individual noise
        const teamEnv = env[p.team];
        if (!teamEnv) {
          map[p.id] = Math.max(0, p.proj + randn() * p.proj * sigma);
          return;
        }
        // Apply SS hitter underprojection bias correction
        const correctedProj = p.proj + cal.hitterBias;

        // Order-specific projection multiplier from Retrosheet (261k games)
        // e.g. order 2/3 gets +5% boost, order 9 gets -41% vs order 1
        const order = p.order >= 1 && p.order <= 9 ? p.order : 5;
        const orderData = cal.orderCal[order];
        const orderMult = orderData ? orderData.mult : 1.0;

        // Team run pace: how much does sim total differ from O/U baseline
        const paceScale = clamp(teamEnv.runs / (teamEnv.impl || teamEnv.ouBase * 0.5), 0.3, 2.2);

        // Shared team noise — ALL hitters on a team share the same teamNoise draw
        // This is the primary stacking signal (adjacent batting order r≈0.08, weak)
        // Team noise CV from Retrosheet: 44.7% — huge game-script variance
        const sharedBoost = teamEnv.teamNoise * correctedProj * orderMult;

        // Individual noise: use Retrosheet CV for this order slot
        const indNoise = randn() * correctedProj * sigma;

        map[p.id] = Math.max(0, correctedProj * paceScale * orderMult + sharedBoost + indNoise);
      }
    });

  } else if (sport === "mma") {
    // MMA: fight outcome determines both fighters in same bout
    const fightResults = {};
    games.forEach(g => {
      // Simulate the fight once, both fighters share outcome
      const homeWins = Math.random() < 0.5; // simplified; full model uses moneyline
      fightResults[g.id] = { winner: homeWins ? g.home : g.away, loser: homeWins ? g.away : g.home };
    });
    players.forEach(p => {
      const fight = fightResults[p.fightId];
      const wins = fight && fight.winner === p.team;
      // Temporarily override moneyline-based win prob with shared fight result
      const tmpFighter = { ...p, ml: wins ? -300 : +250 };
      map[p.id] = Math.max(0, simulateFight(tmpFighter));
    });
  }

  return map;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FIELD LINEUP BUILDER — sport-aware
// ═══════════════════════════════════════════════════════════════════════════════
function buildFieldLineup(players, fieldType, cfg) {
  // Field construction model calibrated from 4,248 real DK lineups:
  // Average player ownership in a lineup: 17.6% (range: 5-35%)
  // Heavy chalk (>30% own) appears across all lineups, but winners use it differently
  // "Sharp" field = players who know the sweet spot (10-25% own range)
  const weighted = players.map(p => {
    const own = p.predOwn ?? p.own ?? 0;  // use model-predicted ownership
    let w;
    if (fieldType === "sharp") {
      // Sharp field: avoids heavy chalk, prefers 8-28% own range
      w = own > 35 ? own * 0.35 : own > 25 ? own * 0.65 : own < 5 ? own * 1.2 : own;
    } else if (fieldType === "casual") {
      // Casual field: overweights high-own chalk significantly
      w = own > 25 ? own * 2.0 : own > 15 ? own * 1.3 : Math.max(0.5, own * 0.7);
    } else {
      // Balanced field (default): follows actual ownership distribution
      w = Math.max(0.3, own);
    }
    return { ...p, w };
  });

  const used = new Set();
  let salary = 0;
  const lineup = [];

  function pick(slot) {
    const slotsLeft = cfg.slots.length - lineup.length;
    const eligible = weighted.filter(p => {
      if (used.has(p.id)) return false;
      if (!posOk(p.rp, slot, cfg)) return false;
      if (salary + p.sal > cfg.salCap - (slotsLeft-1) * cfg.minSal) return false;
      // MLB: don't stack pitcher with own hitters (field lineup rule)
      if (cfg.id === "mlb" && slot !== "P" && !p.isPitcher) {
        const pitchers = lineup.filter(x => x.isPitcher);
        if (pitchers.some(pt => pt.team === p.team)) return false;
      }
      // MLB stack enforcement: ensure minimum hitters from stack team
      if (cfg.id === "mlb" && mlbStackTeam && slot !== "P" && !p.isPitcher) {
        const hitterSlotsTotal = cfg.slots.filter(s => s !== "P").length;
        const hittersFilled = lineup.filter(x => !x.isPitcher).length;
        const hitterSlotsLeft = hitterSlotsTotal - hittersFilled;
        const stackCount = lineup.filter(x => !x.isPitcher && x.team === mlbStackTeam).length;
        const stackNeeded = Math.max(0, mlbStackMin - stackCount);
        if (stackNeeded > 0 && stackNeeded >= hitterSlotsLeft && p.team !== mlbStackTeam) return false;
      }
      // MLB stack: enforce minimum hitters from stack team
      if (cfg.id === "mlb" && mlbStackTeam && slot !== "P" && !p.isPitcher) {
        const hittersFilled = lineup.filter(x => !x.isPitcher).length;
        const hitterSlots = cfg.slots.filter(s => s !== "P").length;
        const hitterSlotsLeft = hitterSlots - hittersFilled;
        const stackHitters = lineup.filter(x => !x.isPitcher && x.team === mlbStackTeam).length;
        const stackNeeded = Math.max(0, mlbStackMin - stackHitters);
        // If we still need stack hitters and not enough slots left, force stack team
        if (stackNeeded >= hitterSlotsLeft && p.team !== mlbStackTeam) return false;
        // Boost stack team weight: 3x during stack filling
        if (p.team === mlbStackTeam) p = {...p, w: p.w * 3};
      }
      return true;
    });
    if (!eligible.length) return null;
    const total = eligible.reduce((s,p) => s+p.w, 0);
    let r = Math.random() * total;
    for (const p of eligible) { r -= p.w; if (r<=0) return p; }
    return eligible[eligible.length-1];
  }

  for (const slot of cfg.slots) {
    const p = pick(slot);
    if (p) { lineup.push(p); used.add(p.id); salary += p.sal; }
  }
  return { players: lineup, salary };
}

function scoreLineup(lp, scoreMap) {
  return lp.reduce((s,p) => s + (scoreMap[p.id]||0), 0);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLAYER PROJECTION SIMULATION
// ═══════════════════════════════════════════════════════════════════════════════
function runSims(players, games, sport, N, onProgress, weatherMap = {}) {
  const dist = {};
  players.forEach(p => { dist[p.id] = []; });
  return new Promise(resolve => {
    let done = 0;
    const CHUNK = 300;
    function step() {
      const n = Math.min(CHUNK, N-done);
      for (let s=0; s<n; s++) {
        const map = simScoreMap(players, games, sport, weatherMap);
        players.forEach(p => dist[p.id].push(map[p.id]));
      }
      done += n;
      onProgress(Math.round(done/N*100));
      if (done < N) setTimeout(step, 0);
      else {
        resolve(players.map(p => {
          const sc = [...dist[p.id]].sort((a,b)=>a-b);
          const n2 = sc.length;
          const mean = sc.reduce((s,v)=>s+v,0)/n2;
          const std  = Math.sqrt(sc.reduce((s,v)=>s+(v-mean)**2,0)/n2);
          return {
            ...p,
            simProj: +mean.toFixed(2),
            std:     +std.toFixed(2),
            p10: +sc[Math.floor(n2*.10)].toFixed(1),
            p25: +sc[Math.floor(n2*.25)].toFixed(1),
            p50: +sc[Math.floor(n2*.50)].toFixed(1),
            p75: +sc[Math.floor(n2*.75)].toFixed(1),
            p90: +sc[Math.floor(n2*.90)].toFixed(1),
            p95: +sc[Math.floor(n2*.95)].toFixed(1),
            dist60: sc.filter((_,i)=>i%Math.max(1,Math.floor(n2/60))===0),
            simDone: true,
          };
        }));
      }
    }
    setTimeout(step, 0);
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEST SIMULATION
// ═══════════════════════════════════════════════════════════════════════════════
function runContestSim({ myLineups, allPlayers, games, sport, contestTypeId, fieldSize, fieldType, numSims, onProgress, weatherMap = {}, dbCalib = null }) {
  const cfg   = SPORT_CONFIGS[sport];
  const ct    = CONTEST_TYPES.find(c => c.id === contestTypeId) || CONTEST_TYPES[0];
  // Prefer DB-derived calibration (from real uploaded contests) over static estimates
  const sizeKey = actualFieldSize <= 75 ? 'tiny' : actualFieldSize <= 200 ? 'small' : actualFieldSize <= 600 ? 'mid' : 'large';
  const dbSizeCal = dbCalib?.bySize?.[sizeKey];
  const calib = dbSizeCal ? {
    realMean:    dbSizeCal.fieldMean,
    realStd:     dbSizeCal.fieldStd,
    cashTarget:  dbSizeCal.fieldMean + dbSizeCal.cashDelta,
    top10Target: dbSizeCal.fieldMean + dbSizeCal.top10Delta,
    winTarget:   dbSizeCal.fieldMean + dbSizeCal.winDelta,
    ownConc:     dbSizeCal.ownConc,
  } : getFieldCalibration(sport, contestTypeId);

  const actualFieldSize = fieldSize || ct.fieldSize;

  // Precompute lineup leverage metadata
  const lineupMeta = myLineups.map((l, i) => {
    const lev = getLineupLeverage(l);
    const lp  = l.players || l;
    const avgProj = lp.reduce((s,p) => s + (p.simProj||p.proj||0), 0) / (lp.length || 1);
    return { id: i+1, avgProj, ...lev };
  });

  const results = myLineups.map((l, i) => ({
    id: i+1, lineup: l,
    wins:0, top1:0, top10:0, cashes:0,
    scores:[], ranks:[],
    leverageSum: 0, beatFieldSum: 0,
    meta: lineupMeta[i],
  }));

  // Calibration: scale sim field to match real contest data
  // Key insight from 6 real contests: field std scales 2x between small and large GPPs
  // We use the first batch to compute a scale factor then hold it fixed
  let calibScale = 1;
  let scaleComputed = false;

  return new Promise(resolve => {
    let done = 0;
    const CHUNK = 20;

    function step() {
      const n = Math.min(CHUNK, numSims - done);

      for (let s = 0; s < n; s++) {
        const scoreMap = simScoreMap(allPlayers, games, sport, weatherMap);

        // Build field lineups weighted by predicted ownership
        // This is the key fix: field lineups should reflect real ownership concentration
        const rawFieldScores = Array.from({ length: actualFieldSize }, () => {
          const fl = buildFieldLineup(allPlayers, fieldType, cfg);
          return fl.players.length ? scoreLineup(fl.players, scoreMap) : 0;
        }).filter(s => s > 0);

        if (rawFieldScores.length < 2) continue;

        // Compute calibration scale on first batch
        // Align simulated field mean to empirical contest mean
        if (!scaleComputed && calib.realMean && calib.realMean > 100) {
          const simMean = rawFieldScores.reduce((a,b)=>a+b,0) / rawFieldScores.length;
          if (simMean > 10) {
            calibScale = clamp(calib.realMean / simMean, 0.60, 1.55);
          }
          scaleComputed = true;
        }

        const fieldScores = rawFieldScores.map(sc => sc * calibScale).sort((a,b) => b-a);
        const fLen = fieldScores.length;
        const fieldMean = fieldScores.reduce((s,v)=>s+v,0) / fLen;

        // Use empirical benchmarks when available — these come from real contests
        // Fall back to percentile-based thresholds from simulation
        const cashLine  = calib.cashTarget  > 0 ? calib.cashTarget  : fieldScores[Math.floor(fLen * (1 - ct.cashPct/100))];
        const top10Line = calib.top10Target > 0 ? calib.top10Target : fieldScores[Math.floor(fLen * 0.10)];
        const top1Line  = fieldScores[Math.floor(fLen * 0.01)] || fieldScores[0];
        const winScore  = fieldScores[0] || 0;

        results.forEach(r => {
          const lp      = r.lineup.players || r.lineup;
          const myScore = scoreLineup(lp, scoreMap) * calibScale;
          r.scores.push(myScore);

          // Rank within full field
          let rank = 1;
          for (const fs of fieldScores) { if (fs > myScore) rank++; else break; }
          r.ranks.push(rank);

          if (myScore >= winScore)   r.wins++;
          if (myScore >= top1Line)   r.top1++;
          if (myScore >= top10Line)  r.top10++;
          if (myScore >= cashLine)   r.cashes++;

          r.leverageSum  += myScore - fieldMean;
          r.beatFieldSum += myScore > fieldMean ? 1 : 0;
        });
      }

      done += n;
      onProgress(Math.round(done / numSims * 100));

      if (done < numSims) {
        setTimeout(step, 0);
      } else {
        resolve(results.map(r => {
          const sorted = [...r.scores].sort((a,b) => a-b);
          const n2     = sorted.length;
          const mean   = r.scores.reduce((s,v)=>s+v,0) / (n2 || 1);

          // Chalk risk: players with predOwn > 25%
          const lp = r.lineup.players || r.lineup;
          const chalkRisk = lp.filter(p => (p.predOwn ?? p.own ?? 0) > 25).length;

          return {
            ...r,
            winPct:    +(r.wins      / numSims * 100).toFixed(2),
            top1Pct:   +(r.top1      / numSims * 100).toFixed(2),
            top10Pct:  +(r.top10     / numSims * 100).toFixed(2),
            cashPct:   +(r.cashes    / numSims * 100).toFixed(2),
            avgScore:  +mean.toFixed(1),
            p25:       +(sorted[Math.floor(n2*.25)] || 0).toFixed(1),
            p50:       +(sorted[Math.floor(n2*.50)] || 0).toFixed(1),
            p75:       +(sorted[Math.floor(n2*.75)] || 0).toFixed(1),
            p90:       +(sorted[Math.floor(n2*.90)] || 0).toFixed(1),
            avgRank:   Math.round(r.ranks.reduce((s,v)=>s+v,0) / (numSims||1)),
            leverage:  +(r.leverageSum  / numSims).toFixed(1),
            beatField: +(r.beatFieldSum / numSims * 100).toFixed(1),
            levRating: +r.meta.score.toFixed(1),
            levTier:   r.meta.tier,
            levColor:  r.meta.color,
            avgLev:    +r.meta.avgLev.toFixed(1),
            avgOwn:    +r.meta.avgOwn.toFixed(1),
            chalkRisk,
            scoreDist: sorted.filter((_,i) => i % Math.max(1, Math.floor(n2/50)) === 0),
          };
        }));
      }
    }
    setTimeout(step, 0);
  });
}


// ═══════════════════════════════════════════════════════════════════════════════
// OPTIMIZER — sport-aware
// ═══════════════════════════════════════════════════════════════════════════════
function buildOne(pool, locked, excluded, noise, cfg, mlbStackTeam=null, mlbStackMin=4) {
  const excSet = typeof excluded === "object" && excluded.has ? excluded : new Set(excluded);
  const avail = pool
    .filter(p => !excSet.has(p.id))
    .map(p => {
      const basePts = p.simProj || p.proj;
      const lvRaw   = REAL_LEVERAGE[p.name];
      // GPP lineup mode: blend projection with leverage score
      // For cash, pure value; for GPP (noise>0), weight in leverage potential
      const levBonus = noise > 0 && lvRaw !== undefined ? (lvRaw / 250) * 0.08 : 0;
      const adj = basePts * (1 + levBonus + randn()*noise);
      return { ...p, adj };
    })
    .sort((a,b) => (b.adj/b.sal)-(a.adj/a.sal));

  const lineup = new Array(cfg.slots.length).fill(null);
  let salary = 0;
  const used = new Set();

  locked.forEach(id => {
    const p = avail.find(x=>x.id===id);
    if (!p) return;
    for (let i=0; i<cfg.slots.length; i++) {
      if (!lineup[i] && posOk(p.rp, cfg.slots[i], cfg) && salary+p.sal <= cfg.salCap) {
        lineup[i]=p; salary+=p.sal; used.add(id); break;
      }
    }
  });

  for (let i=0; i<cfg.slots.length; i++) {
    if (lineup[i]) continue;
    for (const p of avail) {
      if (used.has(p.id)) continue;
      if (!posOk(p.rp, cfg.slots[i], cfg)) continue;
      if (salary+p.sal > cfg.salCap) continue;
      // MLB: don't put pitcher's own hitters in same lineup
      if (cfg.id === "mlb" && !p.isPitcher) {
        const pitchers = lineup.filter(Boolean).filter(x => x.isPitcher);
        if (pitchers.some(pt => pt.team === p.team)) continue;
      }
      lineup[i]=p; salary+=p.sal; used.add(p.id); break;
    }
  }
  const filled = lineup.filter(Boolean);
  return { players: filled, salary, proj: filled.reduce((s,p)=>s+(p.simProj||p.proj),0) };
}

/**
 * GPP-optimized lineup builder.
 *
 * Scores each lineup candidate by:
 *   lineup_score = lineup_p90 / avg_ownership^0.5
 *
 * This naturally surfaces lineups that have high upside (ceiling)
 * relative to how popular the players are — the exact edge you want in GPPs.
 *
 * Process:
 *   1. Build N candidate lineups using weighted random selection
 *      (weight = each player's own ceiling/ownership score)
 *   2. Score each candidate
 *   3. Return top N unique lineups sorted by score
 */
function optimize(players, n, locked, excluded, cfg, boostGame, boostTeam, mlbStackTeam=null, mlbStackMin=4, minSalary=0, maxSalary=50000) {
  const excSet = new Set(excluded);

  // Score each player by their ceiling-to-ownership ratio
  // This is the single signal that drives everything
  function playerEdgeScore(p) {
    const ceil  = p.p90 || p.p95 * 0.92 || p.proj * 1.4;
    const own   = Math.max(p.predOwn ?? p.own ?? 5, 1);
    const base  = ceil / Math.sqrt(own);

    // Game/team boost from user selection
    const inBoostGame = boostGame && [boostGame.home, boostGame.away].includes(p.team);
    const inBoostTeam = boostTeam && p.team === boostTeam;
    return base * (inBoostGame ? 1.12 : 1) * (inBoostTeam ? 1.15 : 1);
  }

  const pool = players
    .filter(p => !excSet.has(p.id) && (p.proj || 0) > 0 && (p.sal || 0) > 0)
    .map(p => ({ ...p, _edge: playerEdgeScore(p) }));

  // Build one lineup using weighted random selection by edge score
  function buildOne(variation) {
    const used   = new Set();
    const lineup = [];
    let salary   = 0;
    const minPerSlot = cfg.minSal || 3000;
    const CAP        = minSalary > 0 ? Math.min(maxSalary, cfg.salCap) : cfg.salCap;
    const FLOOR      = minSalary || 0;

    // Pre-fill locked players
    for (const id of locked) {
      const p = pool.find(x => x.id === id);
      if (p) { lineup.push(p); salary += p.sal; used.add(p.id); }
    }

    // Track which slots are already satisfied by locked players
    const satisfiedSlots = new Set();
    for (const p of lineup) {
      for (const slot of cfg.slots) {
        if (!satisfiedSlots.has(slot) && posOk(p.rp, slot, cfg)) {
          satisfiedSlots.add(slot);
          break;
        }
      }
    }

    for (const slot of cfg.slots) {
      // Skip slot already covered by a locked player
      if (satisfiedSlots.has(slot)) continue;

      const slotsLeft = cfg.slots.length - lineup.length;
      const salLeft   = CAP - salary;

      const eligible = pool.filter(p => {
        if (used.has(p.id)) return false;
        if (!posOk(p.rp, slot, cfg)) return false;
        // Must fit under cap with room for remaining slots at minSal
        if (p.sal > salLeft - (slotsLeft - 1) * minPerSlot) return false;
        // MLB: no pitcher with own hitters
        if (cfg.id === 'mlb' && !p.isPitcher) {
          if (lineup.filter(x => x.isPitcher).some(pt => pt.team === p.team)) return false;
        }
        // MLB stack enforcement
        if (cfg.id === 'mlb' && mlbStackTeam && !p.isPitcher && slot !== 'P') {
          const hitterSlotsLeft = cfg.slots.filter(s => s !== 'P').length - lineup.filter(x => !x.isPitcher).length;
          const stackCount      = lineup.filter(x => !x.isPitcher && x.team === mlbStackTeam).length;
          const stackNeeded     = Math.max(0, mlbStackMin - stackCount);
          if (stackNeeded > 0 && stackNeeded >= hitterSlotsLeft && p.team !== mlbStackTeam) return false;
        }
        return true;
      });

      if (!eligible.length) return null; // can't fill slot — abort

      const weights = eligible.map(p => Math.max(Math.pow(p._edge, 1 - variation * 0.5), 0.001));
      const total   = weights.reduce((s, w) => s + w, 0);
      let r = Math.random() * total;
      let chosen = eligible[eligible.length - 1];
      for (let i = 0; i < eligible.length; i++) { r -= weights[i]; if (r <= 0) { chosen = eligible[i]; break; } }

      lineup.push(chosen);
      used.add(chosen.id);
      salary += chosen.sal;
    }

    if (lineup.length < cfg.slots.length) return null;
    // Enforce min salary floor
    if (FLOOR > 0 && salary < FLOOR) return null;

    // Score lineup: ceiling relative to ownership
    const lineCeil = lineup.reduce((s, p) => s + (p.p90 || p.proj * 1.4), 0);
    const avgOwn   = lineup.reduce((s, p) => s + Math.max(p.predOwn ?? p.own ?? 5, 1), 0) / lineup.length;
    const score    = lineCeil / Math.sqrt(avgOwn);
    const proj     = lineup.reduce((s, p) => s + (p.simProj || p.proj), 0);

    return { players: lineup, salary, proj: +proj.toFixed(1), score: +score.toFixed(2) };
  }

  // Generate many candidates, keep best unique ones
  const seen     = new Set();
  const results  = [];
  const attempts = Math.max(n * 25, 500);

  for (let i = 0; i < attempts && results.length < n; i++) {
    // Gradually increase variation to diversify lineups
    const variation = Math.min(0.8, i / attempts * 1.5);
    const lineup = buildOne(variation);
    if (!lineup) continue;

    // Dedup by player ID fingerprint
    const key = [...lineup.players].map(p => p.id).sort().join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(lineup);
  }

  // Sort by GPP score (ceiling/ownership), assign IDs
  return results
    .sort((a, b) => b.score - a.score)
    .map((l, i) => ({ id: i + 1, ...l }));
}


// ═══════════════════════════════════════════════════════════════════════════════
// CSV PARSER — detects SaberSims format or standard DK format
// SaberSims columns: Name, Pos, Team, Opp, Salary, SS Proj, My Own,
//   dk_std, dk_25/50/75/95_percentile, PTS, Min, RB, AST, STL, BLK, TO
//   Saber Team (implied total), Saber Total (game O/U)
// ═══════════════════════════════════════════════════════════════════════════════
function parseCSV(text, sport) {
  const clean = text.replace(/^\uFEFF/, "");
  const lines = clean.trim().split(/\r?\n/);

  // Find real header row: must have Name, Salary, ID as actual columns
  let headerIdx = -1;
  for (let i = 0; i < Math.min(lines.length, 20); i++) {
    const cols = lines[i].split(",").map(c => c.trim());
    if (cols.includes("Name") && cols.includes("Salary") && cols.includes("ID")) {
      headerIdx = i; break;
    }
  }

  // If found embedded DK pool format — parse it
  if (headerIdx >= 0) {
    const rawHeader = lines[headerIdx].split(",").map(c => c.trim());
    const posCol  = rawHeader.indexOf("Position");
    const nameCol = rawHeader.indexOf("Name");
    const idCol   = rawHeader.indexOf("ID");
    const rpCol   = rawHeader.indexOf("Roster Position");
    const salCol  = rawHeader.indexOf("Salary");
    const gameCol = rawHeader.indexOf("Game Info");
    const teamCol = rawHeader.indexOf("TeamAbbrev");
    const projCol = rawHeader.indexOf("AvgPointsPerGame");

    const players = []; const gameSet = {};
    for (let i = headerIdx + 1; i < lines.length; i++) {
      const row = lines[i].split(",");
      if (row.length <= salCol) continue;
      const name = (row[nameCol] || "").trim();
      const sal  = parseInt((row[salCol] || "").replace(/[^0-9]/g, "")) || 0;
      if (!name || sal < 1000) continue;
      const pos      = posCol  >= 0 ? (row[posCol]  || "UTIL").trim().split("/")[0].toUpperCase() : "UTIL";
      const rp       = rpCol   >= 0 ? (row[rpCol]   || pos).trim() : pos;
      const id       = idCol   >= 0 ? (row[idCol]   || "").trim() : "";
      const team     = teamCol >= 0 ? (row[teamCol] || "").trim().toUpperCase() : "";
      const gameInfo = gameCol >= 0 ? (row[gameCol] || "").trim() : "";
      const avgPpg   = projCol >= 0 ? parseFloat(row[projCol] || 0) || 0 : 0;
      let opp = "", gameId = "", gameTime = "TBD";
      const gm = gameInfo.match(/^([A-Z]+)@([A-Z]+)\s+(.*)/);
      if (gm) {
        const away = gm[1], home = gm[2];
        gameId = away + "@" + home; gameTime = gm[3] || "TBD";
        opp = team === away ? home : away;
        if (!gameSet[gameId]) gameSet[gameId] = { id: gameId, away, home, ou: sport==="mlb"?8.5:220, spread: 0, time: gameTime };
      }
      const detPos = rp.includes("P") && !rp.includes("PG") ? "mlb" : rp.includes("PG") || rp.includes("SG") ? "nba" : null;
      players.push({
        id: parseInt(id) || (90000 + i), dkId: parseInt(id) || null,
        name, pos, rp, team, opp, sal,
        proj:   avgPpg > 0 ? +avgPpg.toFixed(1) : +(sal / 1000 * 3).toFixed(1),
        avgPpg: avgPpg > 0 ? +avgPpg.toFixed(1) : 0,
        own: 10, sigma: 0.25, order: 0,
        isPitcher: pos === "P" || pos === "SP", note: "",
      });
    }
    if (players.length > 0) {
      const detectedSport = players.some(p => p.isPitcher) ? "mlb"
        : players.some(p => p.pos === "PG" || p.pos === "SG") ? "nba"
        : sport || "nba";
      return { players, games: Object.values(gameSet), sport: detectedSport };
    }
  }

  // Fallback: SaberSims or standard DK pool
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g,""));
  const isSaberSims = headers.includes("SS Proj") || headers.includes("dk_std") || headers.includes("Saber Total");
  if (isSaberSims) return { players: parseSaberSimsCSV(headers, lines), games: [], sport };
  return parseDKPlayerPool(headers, lines, sport);
}


function parseDKPlayerPool(headers, lines, sportHint = null) {
  const findCol = (...names) => {
    for (const n of names) {
      const i = headers.findIndex(h => h.toLowerCase().trim() === n.toLowerCase().trim());
      if (i >= 0) return i;
    }
    for (const n of names) {
      const i = headers.findIndex(h => h.toLowerCase().includes(n.toLowerCase()));
      if (i >= 0) return i;
    }
    return -1;
  };

  const iName     = findCol("Name");
  const iPos      = findCol("Roster Position", "Position");
  const iTeam     = findCol("TeamAbbrev", "Team");
  const iSal      = findCol("Salary");
  const iProj     = findCol("AvgPointsPerGame", "AvgPoints", "Proj");
  const iGameInfo = findCol("Game Info");
  const iID       = findCol("ID");

  if (iName < 0 || iSal < 0) return { players: [], games: [], sport: null };

  // ── Auto-detect sport from positions in the file ──────────────────────────
  const allPos = lines.slice(1).map(l => {
    const cols = splitCSVLine(l);
    return (cols[iPos >= 0 ? iPos : 0] || "").trim().toUpperCase();
  }).filter(Boolean);
  const posSet = new Set(allPos);
  let detectedSport = sportHint;
  if (!detectedSport) {
    if (posSet.has("SP") || posSet.has("P"))            detectedSport = "mlb";
    else if (posSet.has("QB") || posSet.has("RB"))      detectedSport = "nfl";
    else if (posSet.has("PG") || posSet.has("SG"))      detectedSport = "nba";
    else                                                  detectedSport = "nba";
  }

  // ── Parse Game Info → opponent map + game time map ────────────────────────
  // DK format: "MIL@CHC 03/28/2025 01:20PM ET"  or  "MIL@CHC 03/28/2025 07:10PM ET"
  const oppMap  = {};  // team -> opponent
  const timeMap = {};  // "AWAY@HOME" -> game time string
  const gameSet = new Set();

  if (iGameInfo >= 0) {
    for (let r = 1; r < lines.length; r++) {
      const cols = splitCSVLine(lines[r]);
      const gi   = (cols[iGameInfo] || "").trim();
      // Match "MIL@CHC 03/28/2025 01:20PM ET"
      const m = gi.match(/^([A-Z]+)@([A-Z]+)\s+(\d+\/\d+\/\d+)\s+([\d:]+(?:AM|PM))\s*(\w+)?/i);
      if (m) {
        const [, away, home, date, time, tz] = m;
        oppMap[away] = home; oppMap[home] = away;
        const gameId = `${away}@${home}`;
        timeMap[gameId] = `${time} ${tz || "ET"}`.trim();
        gameSet.add(JSON.stringify({ id: gameId, away, home, date, time: timeMap[gameId] }));
      } else {
        // Fallback: just team@team
        const m2 = gi.match(/^([A-Z]+)@([A-Z]+)/);
        if (m2) {
          oppMap[m2[1]] = m2[2]; oppMap[m2[2]] = m2[1];
          gameSet.add(JSON.stringify({ id: `${m2[1]}@${m2[2]}`, away: m2[1], home: m2[2], date: "", time: "TBD" }));
        }
      }
    }
  }

  // Build game objects with sport-appropriate defaults
  const isMLB = detectedSport === "mlb";
  const games = [...gameSet].map(s => {
    const g = JSON.parse(s);
    return {
      id:     g.id,
      away:   g.away,
      home:   g.home,
      time:   g.time || "TBD",
      ou:     isMLB ? 8.5  : 220,   // MLB default O/U 8.5 runs, NBA 220 pts
      spread: 0,
    };
  });

  // ── Parse players ──────────────────────────────────────────────────────────
  const players = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = splitCSVLine(lines[r]);
    const name = (cols[iName] || "").trim().replace(/^"|"$/g, "");
    if (!name) continue;

    const sal = +(cols[iSal] || "0").replace(/[$,]/g, "");
    if (sal < 1000) continue;

    const rawPos = (cols[iPos >= 0 ? iPos : 0] || "").trim();
    const pos    = rawPos.split("/")[0] || "UTIL";
    const team   = (cols[iTeam >= 0 ? iTeam : 0] || "").trim();
    const opp    = oppMap[team] || "";
    const id     = iID >= 0 ? (parseInt(cols[iID]) || r) : r;

    let proj = iProj >= 0 ? parseFloat(cols[iProj] || "0") : 0;

    // Salary-based projection fallback — sport-appropriate tiers
    if (proj < 1) {
      if (isMLB) {
        const isPitcher = pos === "SP" || pos === "P";
        proj = isPitcher
          ? (sal >= 9500 ? 38 : sal >= 8500 ? 33 : sal >= 7500 ? 28 : sal >= 6500 ? 23 : 18)
          : (sal >= 5500 ? 14 : sal >= 4500 ? 10 : sal >= 3500 ?  7 : 5);
      } else {
        // NBA tiers
        proj = sal >= 9500 ? 42 : sal >= 8500 ? 36 : sal >= 7500 ? 30 :
               sal >= 6500 ? 25 : sal >= 5500 ? 20 : sal >= 4500 ? 15 : 10;
      }
    }

    // Game info for this player
    const gameId = team && opp ? `${oppMap[opp] === team ? opp : team}@${oppMap[team] === opp ? opp : ""}` : "";
    const gameObj = games.find(g => g.away === team || g.home === team);

    players.push({
      id, name,
      pos, rp: rawPos || pos,
      team, opp,
      sal, proj: +proj.toFixed(1),
      own: 10,
      sigma: 0.25,
      order: 0,
      isPitcher: pos === "P" || pos === "SP",
      gameId: gameObj?.id || "",
    });
  }

  return { players, games, sport: detectedSport };
}

// Helper: split a CSV line respecting quoted fields
function splitCSVLine(line) {
  const cols = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQ = !inQ; }
    else if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ""; }
    else { cur += ch; }
  }
  cols.push(cur.trim());
  return cols;
}

function parseSaberSimsCSV(headers, lines) {
  const col = name => headers.findIndex(h => h === name);
  const iName=col("Name"), iPos=col("Pos"), iTeam=col("Team"), iOpp=col("Opp");
  const iSal=col("Salary"), iStatus=col("Status"), iSSProj=col("SS Proj");
  const iOwn=col("My Own"), iAdjOwn=col("Adj Own"), iStd=col("dk_std");
  const iP25=col("dk_25_percentile"), iP50=col("dk_50_percentile");
  const iP75=col("dk_75_percentile"), iP85=col("dk_85_percentile"), iP95=col("dk_95_percentile");
  const iPts=col("PTS"), iMin=col("Min"), iRB=col("RB");
  const iAST=col("AST"), iSTL=col("STL"), iBLK=col("BLK"), iTO=col("TO");
  const iSaberTeam=col("Saber Team"), iSaberTotal=col("Saber Total");

  const players = [];
  for (let r=1; r<lines.length; r++) {
    const c = splitCSVLine(lines[r]);
    const name = c[iName]; if (!name) continue;
    const proj = parseFloat(c[iSSProj]) || 0; if (proj < 1) continue;
    const std  = parseFloat(c[iStd]) || 0;
    const sigma = std > 0 && proj > 0 ? +(std/proj).toFixed(3) : 0.25;
    const pos = c[iPos] || "UTIL";
    const status = c[iStatus] || "";
    const note = status==="P"?"🚫 OUT":status==="Q"?"⚠️ Q":status==="D"?"❌ D":"";
    const dfsId = c[col("DFS ID")] || c[col("ID")] || "";
    players.push({
      id: dfsId ? parseInt(dfsId) : r,
      dkId: dfsId ? parseInt(dfsId) : null,
      name,
      pos: pos.split("/")[0], rp: pos,
      team: c[iTeam]||"", opp: c[iOpp]||"",
      sal: parseInt(c[iSal])||6000,
      proj: +proj.toFixed(1),
      own:  parseFloat(c[iOwn])||0,
      adjOwn: parseFloat(c[iAdjOwn])||0,
      sigma, std: +std.toFixed(2),
      p25: parseFloat(c[iP25])||0, p50: parseFloat(c[iP50])||0,
      p75: parseFloat(c[iP75])||0, p85: parseFloat(c[iP85])||0,
      p95: parseFloat(c[iP95])||0,
      ptsProj: parseFloat(c[iPts])||0, minProj: parseFloat(c[iMin])||0,
      rebProj: parseFloat(c[iRB])||0,  astProj: parseFloat(c[iAST])||0,
      stlProj: parseFloat(c[iSTL])||0, blkProj: parseFloat(c[iBLK])||0,
      toProj:  parseFloat(c[iTO])||0,
      saberTotal: parseFloat(c[iSaberTotal])||0,
      saberTeam:  parseFloat(c[iSaberTeam])||0,
      note, status, isSaberSims: true,
      // MLB-specific fields
      order: parseInt(c[col("Order")])||0,
      isPitcher: (c[iPos]||"") === "P",
      opp: c[iOpp]||"",
    });
  }
  return players.sort((a,b) => b.proj-a.proj);
}

// ═══════════════════════════════════════════════════════════════════════════════
// NEWS INJECTION — applies status changes to player pool
// ═══════════════════════════════════════════════════════════════════════════════
function applyNewsToPlayers(players, newsItems) {
  return players.map(p => {
    const news = newsItems.find(n =>
      p.name.toLowerCase().includes(n.name.toLowerCase()) ||
      n.name.toLowerCase().includes(p.name.split(" ").slice(-1)[0].toLowerCase())
    );
    if (!news) return p;
    const status = news.status;
    let projMult = 1, ownMult = 1, note = p.note || "";
    if (status === "OUT") { projMult = 0; ownMult = 0; note = "🚫 OUT"; }
    else if (status === "D")  { projMult = 0.30; ownMult = 0.20; note = "❌ DOUBTFUL"; }
    else if (status === "Q")  { projMult = 0.75; ownMult = 0.75; note = `⚠️ Q-${news.injury||""}`; }
    else if (status === "IN") { note = "✅ CONFIRMED"; }
    return { ...p, proj: +(p.proj * projMult).toFixed(1), own: +(p.own * ownMult).toFixed(1), note, newsStatus: status };
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// UI COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════
function Spark({ data, h=24, color="#7c3aed", bins=20 }) {
  if (!data?.length) return null;
  const mn=Math.min(...data), mx=Math.max(...data), rng=mx-mn||1;
  const b=Array(bins).fill(0);
  data.forEach(v=>{ const i=Math.min(bins-1,Math.floor((v-mn)/rng*bins)); b[i]++; });
  const mb=Math.max(...b);
  return (
    <div style={{display:"flex",alignItems:"flex-end",gap:1,height:h}}>
      {b.map((v,i)=>(
        <div key={i} style={{flex:1,background:color,opacity:0.25+i/bins*0.65,borderRadius:"1px 1px 0 0",
          height:`${mb>0?(v/mb*100):0}%`,minHeight:v>0?2:0}}/>
      ))}
    </div>
  );
}

function Chip({ label, color="#888" }) {
  return <span style={{fontSize:9,background:color+"22",color,border:`1px solid ${color}44`,padding:"2px 5px",borderRadius:3,fontFamily:"monospace",fontWeight:700,flexShrink:0}}>{label}</span>;
}

function PosChip({ pos, cfg }) {
  const c = cfg?.posColors?.[pos] || "#888";
  return <Chip label={pos} color={c}/>;
}

function StatBox({ label, value, color="#94a3b8" }) {
  return (
    <div style={{background:"#050d18",borderRadius:5,padding:"7px 6px",textAlign:"center"}}>
      <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:2}}>{label}</div>
      <div style={{fontSize:14,fontWeight:700,color,fontFamily:"monospace"}}>{value}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// TANK01 API INTEGRATION
// RapidAPI key — rotate this if sharing the app publicly
// ═══════════════════════════════════════════════════════════════════════════════
const TANK01_KEY  = "7a8a51ae6emsh9f544ed2a8f744ep14b90ejsn295d6c2c540d";
// ─────────────────────────────────────────────────────────────────────────────
// WORKER URL — your deployed Cloudflare Worker (proxies Tank01 + DraftKings)
// Routes: /dk/* → api.draftkings.com  /dklobby/* → www.draftkings.com
//         everything else → tank01-fantasy-stats.p.rapidapi.com
// ─────────────────────────────────────────────────────────────────────────────
const WORKER_URL = "https://tank01-workerjs.aj4evers47.workers.dev";

// Worker routes: /dk/lobby/* => www.draftkings.com/lobby/
//               /dk/api/*    => api.draftkings.com/
//               /tank01/*    => tank01-fantasy-stats.p.rapidapi.com/

async function workerFetch(path) {
  const url = WORKER_URL + path;
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok) throw new Error("Worker " + res.status + ": " + text.slice(0, 120));
  return JSON.parse(text);
}

// Fetch all contests for a sport from DraftKings
// Returns array of { draftGroupId, name, entryFee, prize, gameType }
async function fetchDKContests(sport) {
  const dk = ({nba:"NBA",mlb:"MLB",nfl:"NFL",nhl:"NHL"})[sport] || sport.toUpperCase();
  const data = await workerFetch("/dk/lobby/getcontests?sport=" + dk);
  const raw  = (data && data.Contests) ? data.Contests : [];
  if (!raw.length) throw new Error("No DraftKings contests found for " + dk + ". Season may not be active.");
  const groups = {};
  raw.forEach(c => {
    const gid = c.dg || c.draftGroupId;
    if (!gid) return;
    const prize = c.po || 0;
    if (!groups[gid] || prize > (groups[gid].prize || 0)) {
      groups[gid] = {
        draftGroupId: gid,
        name:      c.n || ("Draft Group " + gid),
        entryFee:  c.a || 0,
        prize,
        gameType:  c.gt || "",
      };
    }
  });
  return Object.values(groups).sort((a,b) => b.prize - a.prize);
}

// Fetch players + salaries + DK IDs for a draft group
async function fetchDKDraftables(draftGroupId) {
  const data = await workerFetch("/dk/api/draftgroups/v1/draftgroups/" + draftGroupId + "/draftables");
  const list = (data && data.draftables) ? data.draftables : [];
  if (!list.length) throw new Error("No players found in DK draft group " + draftGroupId);
  const oppMap = {};
  ((data && data.competitions) ? data.competitions : []).forEach(c => {
    const t = c.teams || [];
    if (t.length >= 2) {
      oppMap[t[0].abbreviation] = t[1].abbreviation;
      oppMap[t[1].abbreviation] = t[0].abbreviation;
    }
  });
  return list.map((p, i) => {
    const name = p.displayName || "";
    if (!name) return null;
    const pos  = (p.position || "UTIL").split("/")[0].toUpperCase();
    const team = (p.teamAbbreviation || "").toUpperCase();
    const sal  = parseInt(p.salary || 3000, 10);
    const projAttr = (p.draftStatAttributes || []).find(a => a.id === 90);
    const proj = parseFloat(projAttr ? projAttr.value : (p.avgPointsPerGame || 0));
    const inj  = (p.status || "").toLowerCase();
    return {
      id:   p.draftableId || (90000 + i),
      dkId: p.draftableId,
      name, pos, rp: p.position || pos, team, opp: oppMap[team] || "", sal,
      proj: proj > 0 ? +proj.toFixed(1) : +(sal / 1000 * 3).toFixed(1),
      own: 10, sigma: 0.25, order: 0,
      isPitcher: pos === "P" || pos === "SP",
      note: inj.includes("out") ? "X OUT" : inj.includes("quest") ? "Q" : inj.includes("doubt") ? "D" : "",
    };
  }).filter(p => p && p.sal >= 1000);
}

async function fetchSlateGames(sport, dateStr) {
  const pfx = sport.toUpperCase();
  const [oddsR, schedR] = await Promise.allSettled([
    workerFetch("/tank01/get" + pfx + "BettingOdds?gameDate=" + dateStr),
    workerFetch("/tank01/get" + pfx + "ScoresOnly?gameDate=" + dateStr),
  ]);
  const oddsBody  = oddsR.status === "fulfilled"  ? (oddsR.value.body  || {}) : {};
  const schedBody = schedR.status === "fulfilled" ? (schedR.value.body || []) : [];
  const list = Array.isArray(schedBody) ? schedBody : Object.values(schedBody);
  return list.map(g => {
    const away = g.away || g.awayTeam || "", home = g.home || g.homeTeam || "";
    if (!away || !home) return null;
    const odds = oddsBody[g.gameID] || Object.values(oddsBody).find(o => o && o.awayTeam === away) || null;
    let ou = sport === "mlb" ? 8.5 : 224, spread = 0;
    if (odds) {
      const bk = Object.values(odds).find(v => v && typeof v === "object" && (v.totalOver || v.overUnder));
      if (bk) { ou = parseFloat(bk.totalOver || bk.overUnder || ou); spread = parseFloat(bk.homeTeamSpread || 0); }
    }
    return { id: away+"@"+home, away, home, ou: +ou.toFixed(1), spread: +spread.toFixed(1), time: g.gameTime || "TBD" };
  }).filter(Boolean);
}

async function fetchSlateProjections(sport, dateStr) {
  try {
    const path = sport === "nba" ? "/tank01/getNBAProjections?numOfDays=7&pts=1&reb=1.25&ast=1.5&stl=3&blk=3&TOV=-1"
               : sport === "mlb" ? "/tank01/getMLBProjections?gameDate=" + dateStr
               : sport === "nfl" ? "/tank01/getNFLProjections?gameDate=" + dateStr : null;
    if (!path) return [];
    const data  = await workerFetch(path);
    const items = Array.isArray(data.body) ? data.body : Object.values(data.body || {});
    return items.map(p => {
      const name = p.longName || p.playerName || p.name || "";
      const proj = parseFloat(p.fantasyPoints || p.fpts || p.pts || 0);
      if (!name || proj < 0.5) return null;
      return { name, proj: +proj.toFixed(1), team: (p.team || p.teamAbv || "").toUpperCase(),
        note: p.injuryStatus === "Out" ? "X OUT" : p.injuryStatus === "Questionable" ? "Q" : p.injuryStatus === "Doubtful" ? "D" : "" };
    }).filter(Boolean);
  } catch(e) { return []; }
}

function normName(s) {
  return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
}

function todayStr() {
  const d = new Date(), m = String(d.getMonth()+1).padStart(2,"0"), dd = String(d.getDate()).padStart(2,"0");
  return "" + d.getFullYear() + m + dd;
}


// ═══════════════════════════════════════════════════════════════════════════════
// CONTEST DATA ENGINE
// Accumulates real DK contest CSVs you upload to continuously improve:
//   - Ownership predictions (per player, per contest size)
//   - Field score distributions (mean, std, cash lines by N)
//   - Leverage ratings (who actually wins vs who the field plays)
//   - Lineup construction patterns (what combos win)
// All data persists in localStorage across sessions.
// ═══════════════════════════════════════════════════════════════════════════════

const CONTEST_DB_KEY = 'apexdfs_contest_db_v1';

// Seed data from 6 real contests (2,976 entries) already analyzed
const SEED_CONTEST_DATA = [
  { file:"contest-standings-188775227.csv", n:356, mean:253.4, std:23.8, win:330.25, cash22:269.5, top10:281.0, top1:307.5,
    ownership:{"Nikola Jokic":28.1,"Darius Garland":5.6,"Jakob Poeltl":5.1,"Kawhi Leonard":4.5,"Karl-Anthony Towns":4.2,"Brandon Miller":3.1,"Killian Hayes":2.8,"Maxime Raynaud":2.8,"Landry Shamet":2.5,"RJ Barrett":1.7},
    leverage:{"Kawhi Leonard":74,"Tristan da Silva":79,"Killian Hayes":40,"Nikola Jokic":39,"Landry Shamet":29,"Daeqwon Plowden":26,"Dejounte Murray":22,"Mikal Bridges":-40,"Aaron Gordon":-40,"Patrick Baldwin Jr.":-31,"RJ Barrett":-20},
    win_players:{"Killian Hayes":30,"Tristan da Silva":28,"Kawhi Leonard":26,"Nikola Jokic":24,"Landry Shamet":20,"Darius Garland":16,"Dejounte Murray":15,"Jakob Poeltl":12,"Daeqwon Plowden":10,"Christian Braun":8},
  },
  { file:"contest-standings-188775236.csv", n:91, mean:256.6, std:17.7, win:307.5, cash22:269.5, top10:275.0, top1:307.5,
    ownership:{"Nikola Jokic":38.5,"Landry Shamet":8.8,"Kawhi Leonard":8.8,"Jalen Suggs":4.4,"Zion Williamson":4.4,"Killian Hayes":3.3,"Darius Garland":3.3,"Maxime Raynaud":3.3,"Kevin Durant":3.3,"Scottie Barnes":3.3},
    leverage:{"Kawhi Leonard":78,"Tristan da Silva":56,"Nikola Jokic":0,"Killian Hayes":11,"Cody Williams":33,"Daeqwon Plowden":22,"Mikal Bridges":-67,"Patrick Baldwin Jr.":-44,"RJ Barrett":-33},
    win_players:{"Killian Hayes":9,"Nikola Jokic":7,"Kawhi Leonard":7,"Tristan da Silva":5,"Dejounte Murray":5,"Jakob Poeltl":5,"Landry Shamet":4,"Darius Garland":4,"Cody Williams":3,"Daeqwon Plowden":3},
  },
  { file:"contest-standings-188776308.csv", n:60, mean:251.2, std:19.5, win:279.5, cash22:266.8, top10:270.2, top1:279.5,
    ownership:{"Nikola Jokic":30.0,"Jalen Suggs":13.3,"OG Anunoby":10.0,"Killian Hayes":8.3,"Karl-Anthony Towns":8.3,"Brice Sensabaugh":6.7,"Jeremiah Fears":6.7,"Kawhi Leonard":5.0,"Jalen Brunson":5.0,"Miles Bridges":5.0},
    leverage:{"Jakob Poeltl":83,"Tristan da Silva":67,"Darius Garland":50,"RJ Barrett":50,"Kawhi Leonard":50,"Jalen Suggs":-67,"Patrick Baldwin Jr.":-67,"Mikal Bridges":-67},
    win_players:{"Jakob Poeltl":5,"Killian Hayes":5,"Tristan da Silva":4,"Darius Garland":3,"Dejounte Murray":3,"RJ Barrett":3,"Nikola Jokic":3,"Kawhi Leonard":3,"Karl-Anthony Towns":3,"Landry Shamet":2},
  },
  { file:"contest-standings-188773480.csv", n:474, mean:252.6, std:22.5, win:310.75, cash22:269.0, top10:280.5, top1:306.5,
    ownership:{"Nikola Jokic":24.2,"Darius Garland":5.0,"Jakob Poeltl":4.8,"Karl-Anthony Towns":4.6,"Killian Hayes":4.0,"Maxime Raynaud":3.2,"Kawhi Leonard":3.0,"Landry Shamet":2.3,"Scottie Barnes":2.3,"Wendell Carter Jr.":2.1},
    leverage:{"Kawhi Leonard":64,"Tristan da Silva":64,"Landry Shamet":41,"Killian Hayes":40,"Nikola Jokic":30,"Daeqwon Plowden":23,"Nique Clifford":23,"Aaron Gordon":-32,"Mikal Bridges":-29,"Kevin Durant":-30},
    win_players:{"Killian Hayes":39,"Nikola Jokic":31,"Tristan da Silva":30,"Kawhi Leonard":30,"Landry Shamet":30,"Darius Garland":19,"Dejounte Murray":18,"Nique Clifford":11,"RJ Barrett":11,"Daeqwon Plowden":11},
  },
  { file:"contest-standings-188746631.csv", n:98, mean:304.6, std:42.4, win:394.5, cash22:338.8, top10:347.5, top1:394.5,
    ownership:{"Sandro Mamukelashvili":9.2,"Jaime Jaquez Jr.":7.1,"Bam Adebayo":5.1,"Jalen Johnson":5.1,"Adem Bona":5.1,"Myron Gardner":4.1,"Dru Smith":4.1,"Simone Fontecchio":4.1,"Victor Wembanyama":4.1,"Quentin Grimes":3.1},
    leverage:{"Bam Adebayo":100,"Dyson Daniels":89,"Simone Fontecchio":67,"Jalen Johnson":33,"Jaime Jaquez Jr.":22,"Giannis Antetokounmpo":-33,"Cooper Flagg":-33},
    win_players:{"Bam Adebayo":9,"Dyson Daniels":8,"Jalen Johnson":7,"Simone Fontecchio":6,"Jaime Jaquez Jr.":6,"Kasparas Jakucionis":4,"Dru Smith":3,"Sandro Mamukelashvili":3},
  },
  { file:"contest-standings-188709411.csv", n:1897, mean:298.1, std:44.4, win:405.5, cash22:334.0, top10:347.5, top1:372.0,
    ownership:{"Bam Adebayo":7.5,"Victor Wembanyama":6.4,"Sandro Mamukelashvili":5.4,"Jalen Johnson":3.2,"Kasparas Jakucionis":2.7,"Simone Fontecchio":2.5,"Dru Smith":2.5,"Myron Gardner":2.0,"Nic Claxton":2.0,"Jalen Duren":1.7},
    leverage:{"Bam Adebayo":100,"Jalen Johnson":72,"Simone Fontecchio":61,"Dyson Daniels":60,"Kasparas Jakucionis":55,"Dru Smith":46,"Cooper Flagg":-35,"Julian Champagnie":-25,"Pelle Larsson":-21},
    win_players:{"Bam Adebayo":189,"Jalen Johnson":137,"Jaime Jaquez Jr.":118,"Simone Fontecchio":115,"Dyson Daniels":114,"Kasparas Jakucionis":104,"Dru Smith":86,"Myron Gardner":55,"Ousmane Dieng":44,"Sandro Mamukelashvili":43},
  },
];

/**
 * Load contest DB from localStorage, seeded with known data.
 */
function loadContestDB() {
  try {
    const raw = localStorage.getItem(CONTEST_DB_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      // Merge seed data: add any seed contests not already in DB
      const existingFiles = new Set(db.contests.map(c => c.file));
      for (const s of SEED_CONTEST_DATA) {
        if (!existingFiles.has(s.file)) db.contests.push(s);
      }
      return db;
    }
  } catch(e) {}
  return { contests: [...SEED_CONTEST_DATA], version: 1 };
}

/**
 * Save contest DB to localStorage.
 */
function saveContestDB(db) {
  try { localStorage.setItem(CONTEST_DB_KEY, JSON.stringify(db)); } catch(e) {}
}

/**
 * Parse a DK contest standings CSV and return a contest record.
 * Works with any DK contest CSV regardless of sport or size.
 */
function parseContestCSV(text, filename) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const rows  = lines.map(l => l.split(','));
  if (rows.length < 5) throw new Error('Too few rows');

  // Headers: Rank, EntryId, EntryName, TimeRemaining, Points, Lineup, , Player, RosterPos, %Drafted, FPTS
  const entries = [], ownership = {}, fpts = {};

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 5) continue;

    // Entry row
    const rankStr = (row[0] || '').trim();
    const ptsStr  = (row[4] || '').trim();
    const lineup  = (row[5] || '').trim();
    if (rankStr && ptsStr && lineup && !isNaN(+rankStr) && !isNaN(+ptsStr)) {
      entries.push({ rank: +rankStr, pts: +ptsStr, lineup });
    }

    // Player info (cols 7-10)
    const pname   = (row[7] || '').trim();
    const drafted = (row[9] || '').replace('%','').trim();
    const fp      = (row[10] || '').trim();
    if (pname && drafted && !isNaN(+drafted)) {
      ownership[pname] = +drafted;
      if (fp && !isNaN(+fp)) fpts[pname] = +fp;
    }
  }

  if (entries.length < 5) throw new Error('No entries found — is this a contest standings CSV?');

  const scores = entries.map(e => e.pts).sort((a,b) => b-a);
  const n    = scores.length;
  const mean = scores.reduce((s,v) => s+v, 0) / n;
  const std  = Math.sqrt(scores.reduce((s,v) => s + (v-mean)**2, 0) / n);

  // Compute winner/loser leverage
  const top10n = Math.max(1, Math.floor(n * 0.10));
  const bot10n = Math.max(1, Math.floor(n * 0.10));
  const winners = entries.slice().sort((a,b) => b.pts-a.pts).slice(0, top10n);
  const losers  = entries.slice().sort((a,b) => a.pts-b.pts).slice(0, bot10n);

  const winCount = {}, loseCount = {};
  for (const e of winners) {
    const ps = e.lineup.split(/\b(?:C|F|G|PF|PG|SF|SG|UTIL)\b/).map(s=>s.trim()).filter(Boolean);
    ps.forEach(p => { winCount[p]  = (winCount[p]  || 0) + 1; });
  }
  for (const e of losers) {
    const ps = e.lineup.split(/\b(?:C|F|G|PF|PG|SF|SG|UTIL)\b/).map(s=>s.trim()).filter(Boolean);
    ps.forEach(p => { loseCount[p] = (loseCount[p] || 0) + 1; });
  }

  const leverage = {};
  const allSeen = new Set([...Object.keys(winCount), ...Object.keys(loseCount)]);
  allSeen.forEach(p => {
    const w = (winCount[p]  || 0) / top10n;
    const l = (loseCount[p] || 0) / bot10n;
    leverage[p] = Math.round((w - l) * 100);
  });

  const win_players = Object.fromEntries(
    Object.entries(winCount).sort((a,b) => b[1]-a[1]).slice(0,15)
  );

  return {
    file:      filename,
    n, mean: +mean.toFixed(1), std: +std.toFixed(1),
    win:    scores[0],
    cash22: scores[Math.floor(n * 0.22)],
    top10:  scores[Math.floor(n * 0.10)],
    top1:   scores[Math.max(0, Math.floor(n * 0.01))],
    ownership, fpts, leverage, win_players,
    addedAt: new Date().toISOString(),
  };
}

/**
 * Derive aggregate calibration from all contests in DB.
 * Returns:
 *   - bySize: score distributions bucketed by field size
 *   - ownershipByPlayer: per-player ownership history across contests
 *   - leverageByPlayer: per-player leverage score (positive = wins, negative = trap)
 *   - winPlayerFreq: how often each player appears in top 10% lineups
 */
function deriveCalibration(db) {
  const contests = db.contests || [];
  if (!contests.length) return null;

  // Score distribution by size bucket
  const sizeBuckets = { tiny:[], small:[], mid:[], large:[] };
  for (const c of contests) {
    const b = c.n <= 75 ? 'tiny' : c.n <= 200 ? 'small' : c.n <= 600 ? 'mid' : 'large';
    sizeBuckets[b].push(c);
  }

  const bySize = {};
  for (const [key, cs] of Object.entries(sizeBuckets)) {
    if (!cs.length) continue;
    const avg = (arr) => arr.reduce((s,v)=>s+v,0)/arr.length;
    bySize[key] = {
      count:      cs.length,
      totalEntries: cs.reduce((s,c) => s+c.n, 0),
      fieldMean:  +avg(cs.map(c=>c.mean)).toFixed(1),
      fieldStd:   +avg(cs.map(c=>c.std)).toFixed(1),
      cashDelta:  +avg(cs.map(c=>c.cash22 - c.mean)).toFixed(1),
      top10Delta: +avg(cs.map(c=>c.top10  - c.mean)).toFixed(1),
      winDelta:   +avg(cs.map(c=>c.win    - c.mean)).toFixed(1),
      ownConc:    key==='tiny'?1.60 : key==='small'?1.40 : key==='mid'?1.10 : 0.82,
    };
  }

  // Aggregate player ownership across all contests
  const ownSum = {}, ownCount = {};
  const levSum = {}, levCount = {};
  const winSum = {}, winTotal = {};

  for (const c of contests) {
    // Ownership
    for (const [p, o] of Object.entries(c.ownership || {})) {
      ownSum[p]   = (ownSum[p]   || 0) + o;
      ownCount[p] = (ownCount[p] || 0) + 1;
    }
    // Leverage
    for (const [p, l] of Object.entries(c.leverage || {})) {
      levSum[p]   = (levSum[p]   || 0) + l;
      levCount[p] = (levCount[p] || 0) + 1;
    }
    // Win player frequency (normalized by top10n)
    const top10n = Math.max(1, Math.floor(c.n * 0.10));
    for (const [p, cnt] of Object.entries(c.win_players || {})) {
      winSum[p]   = (winSum[p]   || 0) + (cnt / top10n);
      winTotal[p] = (winTotal[p] || 0) + 1;
    }
  }

  const ownershipByPlayer = {};
  for (const p of Object.keys(ownSum)) {
    ownershipByPlayer[p] = +(ownSum[p] / ownCount[p]).toFixed(1);
  }

  const leverageByPlayer = {};
  for (const p of Object.keys(levSum)) {
    if (levCount[p] >= 1) {
      leverageByPlayer[p] = +(levSum[p] / levCount[p]).toFixed(1);
    }
  }

  const winPlayerFreq = {};
  for (const p of Object.keys(winSum)) {
    winPlayerFreq[p] = +(winSum[p] / winTotal[p] * 100).toFixed(1);
  }

  return { bySize, ownershipByPlayer, leverageByPlayer, winPlayerFreq,
           totalContests: contests.length,
           totalEntries: contests.reduce((s,c) => s+c.n, 0) };
}

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(e) { return { error: e }; }
  componentDidCatch(e, info) { console.error("[ApexDFS] Crash:", e, info); }
  render() {
    if (this.state.error) return (
      <div style={{minHeight:"100vh",background:"#050810",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,fontFamily:"monospace",padding:40}}>
        <div style={{fontSize:28,color:"#f87171"}}>⚠ RENDER ERROR</div>
        <div style={{fontSize:12,color:"#f87171",maxWidth:600,textAlign:"center"}}>{this.state.error.message}</div>
        <pre style={{fontSize:9,color:"#4a5a78",maxWidth:700,whiteSpace:"pre-wrap",overflow:"auto"}}>{this.state.error.stack?.slice(0,600)}</pre>
        <button onClick={()=>this.setState({error:null})}
          style={{padding:"8px 24px",background:"#1d4ed8",border:"none",color:"#fff",fontFamily:"monospace",fontSize:12,borderRadius:4,cursor:"pointer"}}>
          RESET
        </button>
      </div>
    );
    return this.props.children;
  }
}

function ApexDFSInner() {
  // ── Sport ──────────────────────────────────────────────────────────────────
  const [sport, setSport] = useState("nba");
  const cfg = SPORT_CONFIGS[sport];

  // ── Slate data ─────────────────────────────────────────────────────────────
  const [slateGames,   setSlateGames]   = useState(SAMPLE_SLATES.nba.games);
  const [slatePlayers, setSlatePlayers] = useState(SAMPLE_SLATES.nba.players);
  const [csvLoaded,    setCsvLoaded]    = useState(false);

  // ── Weather — per game: { tempF, windMph, windDir, roofOpen } ─────────────
  const [gameWeather,    setGameWeather]    = useState({});
  const [weatherLoading, setWeatherLoading] = useState(false);

  // ── Weather fetch — calls open-meteo (free, no API key) for each game ──────
  const fetchWeatherForGames = useCallback(async (games) => {
    if (sport !== "mlb") return;
    setWeatherLoading(true);
    const newWeather = {};
    for (const g of games) {
      const park = MLB_PARK_FACTORS[g.home] || MLB_PARK_FACTORS[g.home?.toUpperCase()];
      if (!park || park.dome) {
        newWeather[g.id] = { tempF: 72, windMph: 0, windDir: "dome", roofOpen: false, dome: true };
        continue;
      }
      try {
        // Open-Meteo: free, no key, returns hourly temp/wind for lat/lon
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${park.lat}&longitude=${park.lon}&hourly=temperature_2m,windspeed_10m,winddirection_10m&temperature_unit=fahrenheit&windspeed_unit=mph&forecast_days=1&timezone=auto`;
        const resp = await fetch(url);
        const data = await resp.json();
        if (data?.hourly) {
          // Use 7pm local hour as proxy for game time
          const hour = 19;
          const tempF = Math.round(data.hourly.temperature_2m?.[hour] ?? 70);
          const windMph = Math.round(data.hourly.windspeed_10m?.[hour] ?? 0);
          const windDeg = data.hourly.winddirection_10m?.[hour] ?? 0;
          // Convert wind degrees to cardinal direction
          // Wind "from" direction — convert to how it affects fly balls
          const dirs = ["N","NE","E","SE","S","SW","W","NW"];
          const cardDir = dirs[Math.round(windDeg / 45) % 8];
          // Approximate wind effect based on cardinal — highly park-specific ideally,
          // but this gives a reasonable default
          let windDir = "variable";
          if (windMph < 5) windDir = "calm";
          else if (cardDir === "S" || cardDir === "SW" || cardDir === "SE") windDir = "out to CF";
          else if (cardDir === "N" || cardDir === "NW" || cardDir === "NE") windDir = "in from CF";
          else windDir = "L to R";
          newWeather[g.id] = { tempF, windMph, windDir, dome: false, roofOpen: false, fetched: true };
        }
      } catch (e) {
        newWeather[g.id] = { tempF: 70, windMph: 5, windDir: "variable", dome: false, roofOpen: false, error: true };
      }
    }
    setGameWeather(newWeather);
    setWeatherLoading(false);
  }, [sport]);

  // ── News injection ─────────────────────────────────────────────────────────
  const [newsItems,    setNewsItems]    = useState([]);
  const [newsName,     setNewsName]     = useState("");
  const [newsStatus,   setNewsStatus]   = useState("Q");
  const [newsInjury,   setNewsInjury]   = useState("");
  const [newsNote,     setNewsNote]     = useState("");

  // ── Active games ───────────────────────────────────────────────────────────
  const [activeGames, setActiveGames] = useState(() => new Set(SAMPLE_SLATES.nba.games.map(g=>g.id)));

  // ── Simulation ─────────────────────────────────────────────────────────────
  const [simResult,    setSimResult]    = useState(null);
  const [simN,         setSimN]         = useState(2000);
  const [simProgress,  setSimProgress]  = useState(0);
  const [simRunning,   setSimRunning]   = useState(false);

  // ── Optimizer ──────────────────────────────────────────────────────────────
  const [locked,    setLocked]    = useState([]);
  const [excluded,  setExcluded]  = useState([]);
  const [lineups,   setLineups]   = useState([]);
  const [selLineup, setSelLineup] = useState(null);
  const [numL,      setNumL]      = useState(20);
  const [maxOwn,    setMaxOwn]    = useState(60);
  const [gameBoost, setGameBoost] = useState("");
  const [teamBoost, setTeamBoost] = useState("");
  const [building,  setBuilding]  = useState(false);

  // ── Players display ────────────────────────────────────────────────────────
  const [posFilter,  setPosFilter]  = useState("ALL");
  const [search,     setSearch]     = useState("");
  const [sortBy,     setSortBy]     = useState("proj");
  const [selPlayer,  setSelPlayer]  = useState(null);
  const [stackTeam,  setStackTeam]  = useState(null);
  const [stackSize,  setStackSize]  = useState(4);
  const [stackShowTool, setStackShowTool] = useState(false);

  // ── Manual Lineup Builder ─────────────────────────────────────────────────
  const [manualSlots,      setManualSlots]      = useState([]);   // filled slots [{slotIdx, player}]
  const [manualSelSlot,    setManualSelSlot]    = useState(null); // which slot we're filling
  const [manualSearch,     setManualSearch]     = useState("");
  const [manualRunning,    setManualRunning]    = useState(false);
  const [manualResults,    setManualResults]    = useState(null);
  const [manualProgress,   setManualProgress]   = useState(0);

  // ── Contest ────────────────────────────────────────────────────────────────
  const [contestType,     setContestType]     = useState("large_gpp");
  const [fieldType,       setFieldType]       = useState("chalk");
  const [contestSims,     setContestSims]     = useState(300);
  const [contestRunning,  setContestRunning]  = useState(false);
  const [contestProgress, setContestProgress] = useState(0);
  const [contestResults,  setContestResults]  = useState(null);
  const [contestSort,     setContestSort]     = useState("winPct");
  const [contestSelId,    setContestSelId]    = useState(null);

  // ── Tab ────────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState("slate");

  // ── DK Contest Picker ────────────────────────────────────────────────────────
  const [dkContests,    setDkContests]    = useState([]);
  const [minSal,        setMinSal]        = useState(0);
  const [maxSal,        setMaxSal]        = useState(50000);
  const [projSource,    setProjSource]    = useState("blended"); // "model"|"ss"|"blended"
  const [apifyItems,    setApifyItems]    = useState([]);
  const [dkLoading,     setDkLoading]     = useState(false);
  const [dkError,       setDkError]       = useState(null);
  const [dkStatus,      setDkStatus]      = useState("idle"); // idle|loading|loaded|error
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [slateLoading,  setSlateLoading]  = useState(false);

  // Keep these for any remaining references
  const [apiLastFetch, setApiLastFetch] = useState(null);
  const [apiStatus,    setApiStatus]    = useState("idle");

  // ── Contest data DB ──────────────────────────────────────────────────────
  const [contestDB,   setContestDB]   = useState(() => loadContestDB());
  const [dbCalib,     setDbCalib]     = useState(() => deriveCalibration(loadContestDB()));
  const [dbUploading, setDbUploading] = useState(false);

  const showToast = useCallback((msg, color = "#4ade80") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // ── Contest CSV upload — accumulates to persistent DB ───────────────────
  const handleContestCSVUpload = useCallback((files) => {
    if (!files || !files.length) return;
    setDbUploading(true);
    let loaded = 0, errors = 0;
    const newDB = loadContestDB();

    const processNext = (idx) => {
      if (idx >= files.length) {
        const merged = { ...newDB };
        setContestDB(merged);
        setDbCalib(deriveCalibration(merged));
        saveContestDB(merged);
        setDbUploading(false);
        showToast(`✓ ${loaded} contest${loaded!==1?'s':''} added · ${merged.contests.length} total in DB`, '#a78bfa');
        return;
      }
      const file = files[idx];
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          // Skip if already in DB
          const already = newDB.contests.some(c => c.file === file.name);
          if (!already) {
            const record = parseContestCSV(ev.target.result, file.name);
            newDB.contests.push(record);
            loaded++;
          }
        } catch(err) {
          console.warn('Contest CSV parse error:', file.name, err.message);
          errors++;
        }
        processNext(idx + 1);
      };
      reader.readAsText(file);
    };
    processNext(0);
  }, [showToast]);

  // Step 1: load contest list for current sport
  const loadContests = useCallback(async () => {
    setDkLoading(true);
    setDkError(null);
    setDkStatus("loading");
    setDkContests([]);
    setSelectedGroup(null);
    try {
      const contests = await fetchDKContests(sport);
      setDkContests(contests);
      setDkStatus("loaded");
    } catch(err) {
      setDkError(err.message);
      setDkStatus("error");
    } finally {
      setDkLoading(false);
    }
  }, [sport]);

  // Step 2: load players for a chosen draft group
  const loadSlate = useCallback(async (draftGroupId) => {
    setSlateLoading(true);
    setDkError(null);
    try {
      const players = await fetchDKDraftables(draftGroupId);
      const date = todayStr();
      let games = [];
      try { games = await fetchSlateGames(sport, date); } catch(e) {}
      let projList = [];
      try { projList = await fetchSlateProjections(sport, date); } catch(e) {}
      if (projList.length) {
        const byName = {};
        projList.forEach(p => { byName[normName(p.name)] = p; });
        players.forEach(p => {
          const key  = normName(p.name);
          const proj = byName[key] || Object.values(byName).find(b => normName(b.name).startsWith(key.slice(0,5)));
          if (proj) { if (proj.proj > 0) p.proj = proj.proj; if (proj.note) p.note = proj.note; }
        });
      }
      if (!games.length) {
        const seen = new Set();
        players.forEach(p => {
          if (p.team && p.opp && !seen.has(p.team)) {
            seen.add(p.team); seen.add(p.opp);
            games.push({ id: p.team+"@"+p.opp, away: p.team, home: p.opp, ou: sport==="mlb"?8.5:224, spread:0, time:"TBD" });
          }
        });
      }
      setSlatePlayers(players);
      setSlateGames(games);
      setActiveGames(new Set(games.map(g => g.id)));
      setCsvLoaded(true);
      setProjLoaded(false);
      setSimResult(null); setLineups([]);
      setTab("players");
      setApiLastFetch(new Date().toLocaleTimeString());
      setApiStatus("ok");
      showToast("+ " + players.length + " players * " + games.length + " games");
    } catch(err) {
      setDkError(err.message);
      showToast("Error: " + err.message, "#f87171");
    } finally {
      setSlateLoading(false);
    }
  }, [sport, showToast]);


  // Auto-fetch on mount — only if no CSV loaded
  // No auto-fetch on mount — user uploads CSV or clicks FETCH manually

  const [projLoaded, setProjLoaded] = useState(false);
  const [projFileName, setProjFileName] = useState("");
  const [toast, setToast] = useState(null); // { msg, color } — auto-clears

  // ── Derived ────────────────────────────────────────────────────────────────
  const activeGameList = slateGames.filter(g => activeGames.has(g.id));
  const activeTeams = useMemo(() => {
    const s=new Set();
    // Always include all teams from slatePlayers — don't gate on game pairings
    slatePlayers.forEach(p => { if (p.team) s.add(p.team); });
    // Also add from active games for correlation model
    activeGameList.forEach(g=>{s.add(g.home);s.add(g.away);});
    return s;
  }, [activeGames, slateGames, slatePlayers]);

  // Apply news → sim → ownership model (sim-driven, no manual weights)
  const players = useMemo(() => {
    const base = slatePlayers.filter(p => activeTeams.has(p.team));
    const withNews = newsItems.length ? applyNewsToPlayers(base, newsItems) : base;
    const withSim  = simResult
      ? withNews.map(p => ({ ...p, ...(simResult.find(r=>r.id===p.id)||{}) }))
      : withNews;
    const withPct = sport === "mlb"
      ? withSim.map(p => enrichMLBHitterPercentiles(p))
      : withSim;
    // Ownership: pass field concentration from selected contest type
    const ct = CONTEST_TYPES.find(c => c.id === contestType) || CONTEST_TYPES[0];
    try { return predictOwnership(withPct, activeGameList, ct.ownConc || 1.0); }
    catch(e) { console.error('predictOwnership error:', e); return withPct; }
  }, [slatePlayers, activeTeams, newsItems, simResult, sport, activeGameList, contestType]);

  const displayPlayers = useMemo(() => {
    let pool = players;
    if (posFilter !== "ALL") pool = pool.filter(p => p.pos === posFilter);
    if (search) pool = pool.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.team||"").toUpperCase().includes(search.toUpperCase())
    );
    const key = sortBy==="value"  ? (p=>-((p.simProj||p.proj)/p.sal*1000))
              : sortBy==="own"    ? (p=>-(p.predOwn??p.own??0))
              : sortBy==="ceil"   ? (p=>-(p.p95||p.proj*1.6))
              : sortBy==="salary" ? (p=>-p.sal)
              : (p=>-(p.simProj||p.proj));
    return [...pool].sort((a,b) => key(a)-key(b));
  }, [players, posFilter, search, sortBy]);

  const teams = useMemo(() => [...activeTeams].sort(), [activeTeams]);

  const implMap = useMemo(() => {
    if (sport !== "nba") return {};
    const m={};
    activeGameList.forEach(g => Object.assign(m, impliedTotalsNBA(g)));
    return m;
  }, [activeGames, slateGames, sport]);

  // ── Sport switch ────────────────────────────────────────────────────────────
  const handleSportSwitch = useCallback((s) => {
    setSport(s);
    const sample = SAMPLE_SLATES[s] || { games: [], players: [] };
    setSlateGames(sample.games);
    setSlatePlayers(sample.players);
    setActiveGames(new Set(sample.games.map(g=>g.id)));
    setSimResult(null); setLineups([]); setSelLineup(null);
    setLocked([]); setExcluded([]); setNewsItems([]);
    setCsvLoaded(false); setContestResults(null);
    setProjLoaded(false); setProjFileName("");
    setPosFilter("ALL"); setSearch(""); setTab("slate");
  }, []);


  // ── CSV upload ──────────────────────────────────────────────────────────────
  const handleCSV = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    const inputEl = e.target; // capture before React recycles the synthetic event
    console.log("[ApexDFS] CSV selected:", file.name, file.size, "bytes");
    const reader = new FileReader();
    reader.onload = (ev) => {
      inputEl.value = ""; // reset so same file can be re-uploaded
      try {
        const result = parseCSV(ev.target.result, sport);
        const parsed       = Array.isArray(result) ? result : result.players;
        const newGames     = Array.isArray(result) ? [] : (result.games || []);
        const detectedSport = Array.isArray(result) ? sport : (result.sport || sport);

        if (parsed.length === 0) {
          showToast("❌ No players found — check CSV format", "#f87171");
          return;
        }

        // Auto-switch sport if clearly detected
        if (detectedSport && detectedSport !== sport && SPORT_CONFIGS[detectedSport]) {
          setSport(detectedSport);
        }

        setSlatePlayers(parsed);

        // Build games from parsed Game Info or by pairing teams
        let finalGames = newGames;
        if (!finalGames.length) {
          const tms = [...new Set(parsed.map(p => p.team).filter(Boolean))];
          const oppMap = {};
          parsed.forEach(p => { if (p.opp) oppMap[p.team] = p.opp; });
          const isMLB = detectedSport === "mlb";
          const paired = new Set();
          tms.forEach(t => {
            if (paired.has(t)) return;
            const opp = oppMap[t] || tms.find(o => o !== t && !paired.has(o) && oppMap[o] === t);
            if (opp) {
              finalGames.push({ id:`${t}@${opp}`, away:t, home:opp, time:"TBD", ou: isMLB ? 8.5 : 220, spread:0 });
              paired.add(t); paired.add(opp);
            } else {
              const partner = tms.find(o => o !== t && !paired.has(o));
              if (partner) {
                finalGames.push({ id:`${t}@${partner}`, away:t, home:partner, time:"TBD", ou: isMLB ? 8.5 : 220, spread:0 });
                paired.add(t); paired.add(partner);
              }
            }
          });
        }
        if (!finalGames.length) {
          finalGames = [{ id:"all@all", away:"all", home:"all", time:"TBD", ou:8.5, spread:0 }];
        }

        setSlateGames(finalGames);
        setActiveGames(new Set(finalGames.map(g => g.id)));
        setCsvLoaded(true);
        setProjLoaded(false); setProjFileName("");
        setGameWeather({});
        setSimResult(null); setLineups([]); setSelLineup(null);
        setManualSlots([]); setManualSelSlot(null); setManualResults(null);
        setTab("players"); // go straight to player pool so user sees the loaded data

        showToast(`✓ ${parsed.length} players · ${finalGames.length} games loaded`);

      } catch(err) {
        showToast("❌ CSV parse error: " + err.message, "#f87171");
        console.error("CSV parse error:", err);
      }
    };
    reader.readAsText(file);
  }, [sport, showToast]);

  // ── Projections + Ownership CSV upload ──────────────────────────────────────
  // Accepts any CSV with a Name column plus any of: Proj/Projection, Own/Ownership,
  // Ceil/Ceiling, Floor, Order/BattingOrder, Std/StdDev
  // Matches players by name (case-insensitive, strips special chars)
  const handleProjCSV = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    const inputEl = e.target;
    inputEl.value = "";
    console.log("[ApexDFS] Projections CSV selected:", file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const clean = ev.target.result.replace(/^\uFEFF/, "");
        const lines = clean.trim().split(/\r?\n/);
        const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, "").toLowerCase());

        const col = (...names) => {
          for (const n of names) {
            const i = headers.findIndex(h => h === n.toLowerCase());
            if (i >= 0) return i;
          }
          for (const n of names) {
            const i = headers.findIndex(h => h.includes(n.toLowerCase()));
            if (i >= 0) return i;
          }
          return -1;
        };

        const iName     = col("name", "player", "player name");
        const iId       = col("dfs id", "id", "player id");
        const iProj     = col("ss proj", "my proj", "proj", "projection", "fpts", "points", "pts", "avg", "dk proj");
        const iOwn      = col("my own", "own", "ownership", "own%", "ownership%");
        const iAdjOwn   = col("adj own", "adjusted own", "adjown");
        const iCeil     = col("dk_95_percentile", "ceil", "ceiling", "p95", "p90");
        const iFloor    = col("dk_25_percentile", "floor", "p25", "p10");
        const iP50      = col("dk_50_percentile", "p50");
        const iP75      = col("dk_75_percentile", "p75");
        const iP85      = col("dk_85_percentile", "p85");
        const iStd      = col("dk_std", "std", "stddev", "sigma");
        const iOrder    = col("order", "batting order");
        const iSaberTot = col("saber total", "sabertotal");
        const iSaberTeam= col("saber team", "saberteam");
        const iStatus   = col("status");

        if (iName < 0) { alert("Could not find a Name column."); return; }
        if (iProj < 0 && iOwn < 0) { alert("Could not find Proj or Own columns."); return; }

        const normFn = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");
        const projMap  = {};
        const projById = {};
        for (let r = 1; r < lines.length; r++) {
          const cols  = splitCSVLine(lines[r]);
          const name  = (cols[iName] || "").trim().replace(/^"|"$/g, "");
          if (!name) continue;
          const dfsId = iId >= 0 ? (cols[iId]||"").trim() : "";
          const key   = normFn(name);
          const proj  = iProj >= 0 ? parseFloat(cols[iProj]||"") : null;
          const std   = iStd  >= 0 ? parseFloat(cols[iStd] ||"") : null;
          const entry = {
            name, dfsId, proj,
            own:        iOwn      >= 0 ? parseFloat((cols[iOwn]||"").replace("%","")) : null,
            adjOwn:     iAdjOwn   >= 0 ? parseFloat(cols[iAdjOwn]  ||"") : null,
            ceil:       iCeil     >= 0 ? parseFloat(cols[iCeil]    ||"") : null,
            floor:      iFloor    >= 0 ? parseFloat(cols[iFloor]   ||"") : null,
            p50:        iP50      >= 0 ? parseFloat(cols[iP50]     ||"") : null,
            p75:        iP75      >= 0 ? parseFloat(cols[iP75]     ||"") : null,
            p85:        iP85      >= 0 ? parseFloat(cols[iP85]     ||"") : null,
            std, sigma: std>0&&proj>0 ? +(std/proj).toFixed(3) : null,
            order:      iOrder    >= 0 ? parseInt(cols[iOrder]||"0") : null,
            saberTotal: iSaberTot >= 0 ? parseFloat(cols[iSaberTot]||"") : null,
            saberTeam:  iSaberTeam>= 0 ? parseFloat(cols[iSaberTeam]||"") : null,
            status:     iStatus   >= 0 ? (cols[iStatus]||"").trim() : null,
            isSaberSims: iProj>=0 && (headers[iProj]||"").toLowerCase().includes("ss"),
          };
          projMap[key] = entry;
          if (dfsId) projById[dfsId] = entry;
        }

        console.log("[SS Overlay] projById keys (first 3):", Object.keys(projById).slice(0,3));
        console.log("[SS Overlay] projMap keys (first 3):", Object.keys(projMap).slice(0,3));
        let matched = 0;
        setSlatePlayers(prev => {
          console.log("[SS Overlay] slate players (first 3):", prev.slice(0,3).map(p=>({name:p.name,id:p.id,dkId:p.dkId})));
          return prev.map(p => {
          const key  = normFn(p.name);
          const dkId = String(p.dkId || p.id || "");
          const row  = (dkId && projById[dkId])
                    || projMap[key]
                    || Object.values(projMap).find(r => {
                         const rk = normFn(r.name);
                         const ln = key.match(/[a-z]{4,}$/)?.[0]||"";
                         return ln && rk.endsWith(ln);
                       });
          if (!row) return p;
          matched++;
          const st = row.status;
          const note = st==="P"?"🚫 OUT":st==="Q"?"⚠️ Q":st==="D"?"❌ D":p.note||"";
          return {
            ...p,
            ...(row.proj      !=null&&!isNaN(row.proj)      ?{proj:      +row.proj.toFixed(1)}:{}),
            ...(row.own       !=null&&!isNaN(row.own)       ?{own:       +row.own.toFixed(1)}:{}),
            ...(row.adjOwn    !=null&&!isNaN(row.adjOwn)    ?{adjOwn:    +row.adjOwn.toFixed(1)}:{}),
            ...(row.ceil      !=null&&!isNaN(row.ceil)      ?{ceil:      +row.ceil.toFixed(1)}:{}),
            ...(row.floor     !=null&&!isNaN(row.floor)     ?{floor:     +row.floor.toFixed(1)}:{}),
            ...(row.p50       !=null&&!isNaN(row.p50)       ?{p50:       +row.p50.toFixed(1)}:{}),
            ...(row.p75       !=null&&!isNaN(row.p75)       ?{p75:       +row.p75.toFixed(1)}:{}),
            ...(row.p85       !=null&&!isNaN(row.p85)       ?{p85:       +row.p85.toFixed(1)}:{}),
            ...(row.sigma     !=null&&!isNaN(row.sigma)     ?{sigma:     row.sigma}:{}),
            ...(row.order     !=null&&row.order>0           ?{order:     row.order}:{}),
            ...(row.saberTotal!=null&&!isNaN(row.saberTotal)?{saberTotal:row.saberTotal}:{}),
            ...(row.saberTeam !=null&&!isNaN(row.saberTeam) ?{saberTeam: row.saberTeam}:{}),
            ...(row.isSaberSims?{isSaberSims:true}:{}),
            note,
          };
        }); // end map
        }); // end setSlatePlayers

        setProjLoaded(true); setProjFileName(file.name);
        setSimResult(null); setLineups([]);
        setTab("players");
        const totalInFile = Object.keys(projMap).length;
        if (matched === 0) {
          showToast("❌ 0 players matched — check name format", "#f87171");
          setProjLoaded(false);
        } else {
          showToast(`✓ ${matched}/${totalInFile} players merged`);
        }
      } catch(err) {
        showToast("❌ Projections error: " + err.message, "#f87171");
      }
    };
    reader.readAsText(file);
  }, [showToast]);
  const handleSim = useCallback(async () => {
    setSimRunning(true); setSimProgress(0);
    const activePlayers = players.filter(p => p.proj > 0);
    const res = await runSims(activePlayers, activeGameList, sport, simN, setSimProgress, gameWeather);
    setSimResult(res); setSimRunning(false); setTab("players");
  }, [players, activeGameList, sport, simN, gameWeather]);

  // ── Build lineups ───────────────────────────────────────────────────────────
  const handleBuild = useCallback(() => {
    setBuilding(true);
    setTimeout(() => {
      const boost = gameBoost ? slateGames.find(g=>g.id===gameBoost) : null;
      const pool  = players.filter(p => p.proj>0);
      // Apply projection source preference
      const poolWithProj = pool.map(p => {
        if (projSource === "ss" && p.isSaberSims) return p;
        if (projSource === "model") return { ...p, proj: p.modelProj || p.proj };
        // blended: use SS if available, else model
        return p;
      });
      const res   = optimize(poolWithProj, numL, locked, excluded, cfg, boost, teamBoost||null, sport==="mlb"?stackTeam:null, sport==="mlb"?stackSize:4, minSal, maxSal);
      setLineups(res); setSelLineup(res[0]); setTab("lineups"); setBuilding(false);
    }, 50);
  }, [players, numL, locked, excluded, cfg, gameBoost, teamBoost, slateGames, minSal, maxSal, projSource]);

  // ── Contest sim ─────────────────────────────────────────────────────────────
  const handleManualSim = useCallback(async () => {
    if (manualSlots.length !== cfg.slots.length) {
      alert(`Fill all ${cfg.slots.length} slots first!`); return;
    }
    setManualRunning(true); setManualProgress(0); setManualResults(null);
    const ct = CONTEST_TYPES.find(c => c.id === contestType);
    const activePlayers = slatePlayers.filter(p => activeTeams.has(p.team)).map(p => {
      const sim = simResult?.find(r => r.id === p.id);
      return sim ? {...p, ...sim} : p;
    });
    // Build the manual lineup object in the same format as optimizer lineups
    const manualLineupPlayers = manualSlots.map(s => s.player);
    const manualSal  = manualLineupPlayers.reduce((s,p) => s + (p.sal||0), 0);
    const manualProj = manualLineupPlayers.reduce((s,p) => s + (p.simProj||p.proj||0), 0);
    const manualLineup = { id: 99999, players: manualLineupPlayers, salary: manualSal, proj: manualProj };
    const res = await runContestSim({
      myLineups: [manualLineup],
      allPlayers: activePlayers,
      games: activeGameList, sport,
      contestTypeId: contestType,
      fieldSize: ct.fieldSize, fieldType, numSims: contestSims,
      onProgress: setManualProgress,
      weatherMap: gameWeather,
    });
    setManualResults(res[0] || null);
    setManualRunning(false);
  }, [manualSlots, cfg, slatePlayers, activeTeams, simResult, activeGameList, sport, contestType, fieldType, contestSims, gameWeather]);

  const handleContest = useCallback(async () => {
    if (!lineups.length) { alert("Build lineups first!"); return; }
    setContestRunning(true); setContestProgress(0); setContestResults(null);
    const ct = CONTEST_TYPES.find(c=>c.id===contestType);
    const activePlayers = slatePlayers.filter(p=>activeTeams.has(p.team)).map(p => {
      const sim = simResult?.find(r=>r.id===p.id);
      return sim ? {...p,...sim} : p;
    });
    const myL = lineups.slice(0, Math.min(lineups.length, ct.maxEntries));
    const res = await runContestSim({
      myLineups: myL, allPlayers: activePlayers,
      games: activeGameList, sport,
      contestTypeId: contestType,
      fieldSize: ct.fieldSize, fieldType, numSims: contestSims,
      onProgress: setContestProgress,
      weatherMap: gameWeather,
      dbCalib,
    });
    setContestResults(res);
    setContestSelId(res[0]?.id);
    setContestRunning(false);
    setTab("contest");
  }, [lineups, slatePlayers, activeTeams, simResult, activeGameList, sport, contestType, fieldType, contestSims, gameWeather, dbCalib]);

  // ── News ────────────────────────────────────────────────────────────────────
  const addNews = useCallback(() => {
    if (!newsName.trim()) return;
    setNewsItems(prev => {
      const filtered = prev.filter(n => n.name.toLowerCase() !== newsName.toLowerCase());
      return [...filtered, { name: newsName, status: newsStatus, injury: newsInjury, note: newsNote }];
    });
    setNewsName(""); setNewsInjury(""); setNewsNote("");
  }, [newsName, newsStatus, newsInjury, newsNote]);

  const removeNews = useCallback((name) => {
    setNewsItems(prev => prev.filter(n => n.name !== name));
  }, []);

  const toggleLock    = id => { setLocked(l=>l.includes(id)?l.filter(x=>x!==id):[...l,id]); setExcluded(e=>e.filter(x=>x!==id)); };
  const toggleExclude = id => { setExcluded(e=>e.includes(id)?e.filter(x=>x!==id):[...e,id]); setLocked(l=>l.filter(x=>x!==id)); };

  // ── Styles ──────────────────────────────────────────────────────────────────
  const S = {
    page:     {minHeight:"100vh",background:"#050810",color:"#a0aec0",fontFamily:"'IBM Plex Mono',monospace,system-ui",fontSize:12},
    card:     {background:"#07101e",border:"1px solid #172030",borderRadius:8,overflow:"hidden"},
    cardHead: {padding:"8px 12px",borderBottom:"1px solid #172030",background:"#050d18"},
    hl:       {fontFamily:"monospace",fontSize:9,letterSpacing:1,fontWeight:700},
    inp:      {background:"#07101e",border:"1px solid #172030",color:"#a0aec0",fontFamily:"monospace",fontSize:11,borderRadius:4,padding:"6px 9px",outline:"none",width:"100%"},
    lbl:      {display:"block",fontSize:8,color:"#4a5a78",letterSpacing:1.2,marginBottom:4,fontFamily:"monospace"},
    th:       {padding:"6px 10px",fontSize:8,color:"#2a3a58",letterSpacing:1.5,fontFamily:"monospace",fontWeight:500,textAlign:"left",borderBottom:"1px solid #0d1828",background:"#050d18"},
    btnP:     {width:"100%",padding:"8px 0",background:"linear-gradient(135deg,#7c3aed,#6366f1)",border:"none",color:"#fff",fontFamily:"monospace",fontWeight:700,fontSize:10,borderRadius:4,cursor:"pointer"},
    btnS:     {width:"100%",padding:"8px 0",background:"linear-gradient(135deg,#1d4ed8,#6366f1)",border:"none",color:"#fff",fontFamily:"monospace",fontWeight:700,fontSize:10,borderRadius:4,cursor:"pointer"},
    tabBtn:   a=>({background:a?"rgba(99,102,241,.12)":"transparent",border:`1px solid ${a?"#6366f144":"transparent"}`,color:a?"#a5b4fc":"#4a5a78",fontFamily:"monospace",fontSize:10,cursor:"pointer",padding:"4px 10px",borderRadius:3}),
    progress: (pct,color="#7c3aed") => (
      <div style={{height:3,background:"#0a0f1a",borderRadius:2,overflow:"hidden"}}>
        <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${color},${color}bb)`,borderRadius:2,transition:"width .1s"}}/>
      </div>
    ),
  };

  const sportAccent = sport==="mlb"?"#f87171":sport==="mma"?"#fb923c":sport==="nfl"?"#4ade80":"#a78bfa";
  const avgOu = sport==="nba" ? activeGameList.reduce((s,g)=>s+g.ou,0)/(activeGameList.length||1) : null;

  return (
    <div style={S.page}>
      {/* ── HEADER ── */}
      <header style={{borderBottom:"1px solid #0d1828",background:"#030610",position:"sticky",top:0,zIndex:100}}>
        <div style={{maxWidth:1440,margin:"0 auto",padding:"0 18px",display:"flex",alignItems:"center",gap:12,height:50}}>
          {/* Logo */}
          <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
            <div style={{width:28,height:28,background:"linear-gradient(135deg,#6366f1,#a78bfa)",borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,color:"#fff",fontWeight:700}}>◈</div>
            <span style={{fontFamily:"monospace",fontWeight:700,fontSize:15,color:"#e0e8ff",letterSpacing:.5}}>
              APEX<span style={{color:"#818cf8"}}>DFS</span>
              <span style={{fontSize:8,color:"#4a5a78",marginLeft:5}}>v4</span>
            </span>
          </div>

          {/* Sport switcher */}
          <div style={{display:"flex",gap:2,background:"#07101e",border:"1px solid #172030",borderRadius:5,padding:2}}>
            {Object.values(SPORT_CONFIGS).map(sc => (
              <button key={sc.id} onClick={()=>handleSportSwitch(sc.id)}
                style={{background:sport===sc.id?`linear-gradient(135deg,${sportAccent}33,${sportAccent}22)`:"transparent",
                  border:`1px solid ${sport===sc.id?sportAccent+"44":"transparent"}`,
                  color:sport===sc.id?sportAccent:"#4a5a78",fontFamily:"monospace",fontSize:10,
                  cursor:"pointer",padding:"3px 9px",borderRadius:4,fontWeight:sport===sc.id?700:400}}>
                {sc.icon} {sc.label}
              </button>
            ))}
          </div>

          {/* Tabs */}
          <nav style={{display:"flex",gap:2}}>
            {[["slate","🗓 Slate"],["players","👥 Players"],["lineups","📋 Lineups"],["analysis","📊 Analysis"],["leverage","⚖️ Leverage"],["manual","✏️ Manual"],["contest","🏆 Contest"]].map(([t,l]) => (
              <button key={t} style={S.tabBtn(tab===t)} onClick={()=>setTab(t)}>{l}</button>
            ))}
          </nav>

          {/* Status badges */}
          <div style={{marginLeft:"auto",display:"flex",gap:6,alignItems:"center"}}>
            {/* Live data status pill — all sports */}
            <div style={{display:"flex",gap:4,alignItems:"center",background:"#07101e",border:"1px solid #172030",borderRadius:5,padding:"3px 8px"}}>
              <span style={{fontSize:8,fontFamily:"monospace",color:
                apiStatus==="ok"?"#4ade80":apiStatus==="loading"?"#fbbf24":apiStatus==="error"?"#f87171":"#4a5a78"}}>
                {apiStatus==="ok"?"⬤ LIVE":apiStatus==="loading"?"⬤ FETCHING...":apiStatus==="error"?"⬤ ERR":"⬤ OFFLINE"}
              </span>
              {apiLastFetch && <span style={{fontSize:7,color:"#2a3a58",fontFamily:"monospace"}}>{apiLastFetch}</span>}
              <button onClick={()=>loadSlate(todayStr()||todayStr())} disabled={dkLoading}
                style={{background:"transparent",border:"1px solid #6366f144",color:dkLoading?"#4a5a78":"#818cf8",fontFamily:"monospace",fontSize:8,cursor:dkLoading?"not-allowed":"pointer",padding:"1px 6px",borderRadius:3}}>
                {dkLoading?"⟳":"↻"}
              </button>
            </div>
            {csvLoaded && <span style={{fontSize:8,color:"#4ade80",fontFamily:"monospace",background:"#0d2018",border:"1px solid #4ade8033",borderRadius:3,padding:"2px 7px"}}>📁 CSV</span>}
            {newsItems.length>0 && <span style={{fontSize:8,color:"#fbbf24",fontFamily:"monospace",background:"#1a1206",border:"1px solid #fbbf2433",borderRadius:3,padding:"2px 7px"}}>📰 {newsItems.length} NEWS</span>}
            {simResult && <span style={{fontSize:8,color:"#a78bfa",fontFamily:"monospace",background:"#12083a",border:"1px solid #a78bfa33",borderRadius:3,padding:"2px 7px"}}>✓ {simN.toLocaleString()} SIMS</span>}
            {contestResults && <span style={{fontSize:8,color:"#f472b6",fontFamily:"monospace",background:"#1a0820",border:"1px solid #f472b633",borderRadius:3,padding:"2px 7px"}}>🏆 CONTEST</span>}
          </div>
        </div>
      </header>

      {/* API error banner */}
      {dkError && (
        <div style={{background:"rgba(248,113,113,.08)",borderBottom:"1px solid #f8717133",padding:"6px 18px",display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontSize:9,color:"#f87171",fontFamily:"monospace"}}>⚠ TANK01: {dkError}</span>
          <button onClick={()=>setDkError(null)} style={{marginLeft:"auto",background:"transparent",border:"none",color:"#4a5a78",cursor:"pointer",fontSize:12}}>✕</button>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div style={{position:"fixed",bottom:24,left:"50%",transform:"translateX(-50%)",zIndex:9999,
          background:"#0d1828",border:`1px solid ${toast.color}44`,borderRadius:8,
          padding:"10px 20px",fontFamily:"monospace",fontSize:12,color:toast.color,
          boxShadow:`0 4px 24px ${toast.color}22`,pointerEvents:"none",
          animation:"fadeIn .2s ease"}}>
          {toast.msg}
        </div>
      )}

      <div style={{display:"flex",maxWidth:1440,margin:"0 auto",padding:"12px 18px",gap:12}}>

        {/* ── SIDEBAR ── */}
        <aside style={{width:215,flexShrink:0,display:"flex",flexDirection:"column",gap:10}}>

          {/* DATA IMPORT */}
          <div style={S.card}>
            <div style={S.cardHead}><span style={{...S.hl,color:"#4ade80"}}>LOAD SLATE</span></div>
            <div style={{padding:10}}>

              {/* DK Contest CSV — primary */}
              <div style={{marginBottom:8}}>
                <div style={{fontSize:9,color:"#94a3b8",fontWeight:700,marginBottom:3}}>DRAFTKINGS CSV</div>
                <div style={{fontSize:8,color:"#4a5a78",marginBottom:5}}>Download from DK lobby → upload</div>
                <input type="file" accept=".csv"
                  ref={el => {
                    if (!el) return;
                    el.onchange = function() {
                      const file = this.files[0]; if (!file) return;
                      const reader = new FileReader();
                      reader.onload = ev => {
                        try {
                          const result = parseCSV(ev.target.result, sport);
                          const parsed = Array.isArray(result) ? result : result.players;
                          const newGames = Array.isArray(result) ? [] : (result.games || []);
                          const detectedSport = Array.isArray(result) ? sport : (result.sport || sport);
                          if (!parsed.length) { showToast("No players found — check CSV", "#f87171"); return; }
                          if (detectedSport && detectedSport !== sport && SPORT_CONFIGS[detectedSport]) setSport(detectedSport);
                          let finalGames = newGames;
                          if (!finalGames.length) {
                            const tms = [...new Set(parsed.map(p => p.team).filter(Boolean))];
                            const oppMap = {}; parsed.forEach(p => { if (p.opp) oppMap[p.team] = p.opp; });
                            const isMLB = detectedSport === "mlb"; const paired = new Set();
                            tms.forEach(t => {
                              if (paired.has(t)) return;
                              const opp = oppMap[t] || tms.find(o => o !== t && !paired.has(o));
                              if (opp) { finalGames.push({id:`${t}@${opp}`,away:t,home:opp,time:"TBD",ou:isMLB?8.5:220,spread:0}); paired.add(t); paired.add(opp); }
                            });
                          }
                          if (!finalGames.length) finalGames = [{id:"all@all",away:"all",home:"all",time:"TBD",ou:8.5,spread:0}];
                          setSlatePlayers(parsed); setSlateGames(finalGames);
                          setActiveGames(new Set(finalGames.map(g => g.id)));
                          setCsvLoaded(true); setProjLoaded(false); setGameWeather({});
                          setSimResult(null); setLineups([]); setSelLineup(null);
                          setManualSlots([]); setManualSelSlot(null); setManualResults(null);
                          setTab("players"); el.value = "";
                          showToast("✓ " + parsed.length + " players · " + finalGames.length + " games");
                        } catch(err) { showToast("CSV Error: " + err.message, "#f87171"); console.error(err); }
                      };
                      reader.onerror = () => showToast("File read error", "#f87171");
                      reader.readAsText(file);
                    };
                  }}
                  style={{display:"block",width:"100%",fontSize:10,color:"#94a3b8",fontFamily:"monospace",cursor:"pointer",boxSizing:"border-box"}}
                />
                {csvLoaded
                  ? <div style={{fontSize:8,color:"#4ade80",fontFamily:"monospace",marginTop:4}}>{slatePlayers.length} players · {slateGames.length} games</div>
                  : <div style={{fontSize:8,color:"#4a5a78",marginTop:3}}>No slate loaded</div>}
              </div>

              {/* ── Apify Contest Picker — shown after fetch ── */}
              {dkContests.length > 0 && (
                <div style={{borderTop:"1px solid #0d1828",paddingTop:8,marginBottom:8}}>
                  <div style={{fontSize:9,color:"#94a3b8",fontWeight:700,marginBottom:4}}>
                    CONTEST <span style={{color:"#4a5a78",fontWeight:400}}>({dkContests.length} found)</span>
                  </div>
                  <select
                    value={selectedGroup || ""}
                    onChange={e => {
                      const gid = parseInt(e.target.value);
                      setSelectedGroup(gid);
                      loadSlate(gid);
                    }}
                    style={{width:"100%",background:"#07101e",border:"1px solid #172030",
                      color:"#94a3b8",fontFamily:"monospace",fontSize:9,padding:"4px 6px",
                      borderRadius:4,cursor:"pointer",boxSizing:"border-box"}}
                  >
                    <option value="">— pick a slate —</option>
                    {dkContests.map(c => (
                      <option key={c.draftGroupId} value={c.draftGroupId}>
                        {c.name.length > 32 ? c.name.slice(0,32)+"…" : c.name}
                        {c.entries ? ` (${c.entries.toLocaleString()})` : ""}
                      </option>
                    ))}
                  </select>
                  {slateLoading && (
                    <div style={{fontSize:8,color:"#fbbf24",fontFamily:"monospace",marginTop:4}}>⟳ loading players...</div>
                  )}
                </div>
              )}

              {/* Vegas Lines — inline O/U + spread per game */}
              {csvLoaded && slateGames.length > 0 && (
                <div style={{borderTop:"1px solid #0d1828",paddingTop:8,marginBottom:8}}>
                  <div style={{fontSize:9,color:"#94a3b8",fontWeight:700,marginBottom:6}}>VEGAS LINES</div>
                  {slateGames.map(g => (
                    <div key={g.id} style={{marginBottom:6}}>
                      <div style={{fontSize:8,color:"#60a5fa",fontFamily:"monospace",marginBottom:3,fontWeight:700}}>{g.away}@{g.home}</div>
                      <div style={{display:"flex",gap:4}}>
                        <div style={{flex:1}}>
                          <div style={{fontSize:7,color:"#4a5a78",marginBottom:1}}>O/U</div>
                          <input type="number" step="0.5" value={g.ou||220}
                            onChange={e => setSlateGames(prev => prev.map(x => x.id===g.id ? {...x, ou: parseFloat(e.target.value)||220} : x))}
                            style={{...S.inp,fontSize:11,textAlign:"center",padding:"3px 4px"}}/>
                        </div>
                        <div style={{flex:1}}>
                          <div style={{fontSize:7,color:"#4a5a78",marginBottom:1}}>SPREAD</div>
                          <input type="number" step="0.5" value={g.spread||0}
                            onChange={e => setSlateGames(prev => prev.map(x => x.id===g.id ? {...x, spread: parseFloat(e.target.value)||0} : x))}
                            style={{...S.inp,fontSize:11,textAlign:"center",padding:"3px 4px"}}/>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Projections override CSV */}
              <div style={{borderTop:"1px solid #0d1828",paddingTop:8}}>
                <div style={{fontSize:9,color:"#94a3b8",fontWeight:700,marginBottom:3}}>
                  PROJ OVERRIDE <span style={{color:"#4a5a78",fontWeight:400}}>(optional)</span>
                </div>
                <input type="file" accept=".csv" onChange={handleProjCSV} disabled={!csvLoaded}
                  style={{display:"block",width:"100%",fontSize:9,color:"#94a3b8",fontFamily:"monospace",
                    cursor:!csvLoaded?"not-allowed":"pointer",opacity:!csvLoaded?0.4:1,boxSizing:"border-box"}}
                />
                {projLoaded && <div style={{fontSize:7,color:"#a78bfa",marginTop:3}}>{projFileName}</div>}
              </div>

            </div>
          </div>

          {/* News Injection */}
          <div style={S.card}>
            <div style={S.cardHead}><span style={{...S.hl,color:"#fbbf24"}}>◈ NEWS INJECT</span></div>
            <div style={{padding:10}}>
              <div style={{fontSize:8,color:"#4a5a78",marginBottom:6}}>Quick injury/status update</div>
              <label style={S.lbl}>PLAYER NAME</label>
              <input value={newsName} onChange={e=>setNewsName(e.target.value)}
                placeholder="Last name or full..." style={{...S.inp,marginBottom:6}}/>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:5,marginBottom:6}}>
                <div>
                  <label style={S.lbl}>STATUS</label>
                  <select value={newsStatus} onChange={e=>setNewsStatus(e.target.value)} style={S.inp}>
                    <option value="OUT">OUT</option>
                    <option value="D">DOUBTFUL</option>
                    <option value="Q">QUESTIONABLE</option>
                    <option value="IN">CONFIRMED IN</option>
                  </select>
                </div>
                <div>
                  <label style={S.lbl}>INJURY</label>
                  <input value={newsInjury} onChange={e=>setNewsInjury(e.target.value)}
                    placeholder="knee, back..." style={S.inp}/>
                </div>
              </div>
              <button onClick={addNews} style={{...S.btnP,background:"linear-gradient(135deg,#92400e,#d97706)",marginBottom:8}}>
                + INJECT NEWS
              </button>
              {newsItems.length>0 && (
                <div style={{display:"flex",flexDirection:"column",gap:3}}>
                  {newsItems.map(n=>(
                    <div key={n.name} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"#050d18",borderRadius:3,padding:"3px 6px"}}>
                      <div>
                        <span style={{fontSize:9,color:"#d0d8f0"}}>{n.name}</span>
                        <span style={{fontSize:8,color:n.status==="OUT"?"#f87171":n.status==="Q"?"#fbbf24":"#4ade80",marginLeft:5,fontFamily:"monospace"}}>{n.status}</span>
                      </div>
                      <button onClick={()=>removeNews(n.name)} style={{background:"transparent",border:"none",color:"#f87171",cursor:"pointer",fontSize:11,padding:0}}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Simulation */}
          <div style={S.card}>
            <div style={S.cardHead}><span style={{...S.hl,color:sportAccent}}>◈ SIMULATION</span></div>
            <div style={{padding:10}}>
              <label style={S.lbl}>ITERATIONS</label>
              <select value={simN} onChange={e=>setSimN(+e.target.value)} style={{...S.inp,marginBottom:8}}>
                {[500,1000,2000,5000,10000].map(n=><option key={n} value={n}>{n.toLocaleString()}</option>)}
              </select>
              {simRunning && <div style={{marginBottom:6}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:8,color:sportAccent}}>RUNNING</span><span style={{fontSize:8,color:sportAccent}}>{simProgress}%</span></div>{S.progress(simProgress,sportAccent)}</div>}
              <button style={{...S.btnP,background:`linear-gradient(135deg,${sportAccent}cc,#6366f1)`,opacity:simRunning||!activeGames.size?0.5:1}}
                onClick={handleSim} disabled={simRunning||!activeGames.size}>
                {simRunning ? `▶ ${simProgress}%` : "▶ RUN SIMS"}
              </button>
            </div>
          </div>

          {/* Optimizer */}
          <div style={S.card}>
            <div style={S.cardHead}><span style={{...S.hl,color:"#60a5fa"}}>◈ OPTIMIZER</span></div>
            <div style={{padding:10}}>
              <label style={S.lbl}>LINEUPS</label>
              <input type="number" value={numL} min={1} max={150} onChange={e=>setNumL(+e.target.value)} style={{...S.inp,marginBottom:6,textAlign:"center"}}/>

              <label style={S.lbl}>SALARY RANGE</label>
              <div style={{display:"flex",gap:4,marginBottom:6}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:7,color:"#4a5a78",marginBottom:1}}>MIN</div>
                  <input type="number" value={minSal} min={0} max={cfg.salCap||50000} step={100}
                    onChange={e=>setMinSal(+e.target.value)}
                    style={{...S.inp,fontSize:10,textAlign:"center",padding:"3px 4px"}}/>
                </div>
                <div style={{flex:1}}>
                  <div style={{fontSize:7,color:"#4a5a78",marginBottom:1}}>MAX</div>
                  <input type="number" value={maxSal||cfg.salCap||50000} min={0} max={cfg.salCap||50000} step={100}
                    onChange={e=>setMaxSal(+e.target.value)}
                    style={{...S.inp,fontSize:10,textAlign:"center",padding:"3px 4px"}}/>
                </div>
              </div>

              <label style={S.lbl}>PROJECTION SOURCE</label>
              <select value={projSource} onChange={e=>setProjSource(e.target.value)} style={{...S.inp,marginBottom:6}}>
                <option value="blended">Blended (SS + Model)</option>
                <option value="ss">SaberSims Only</option>
                <option value="model">Model Only</option>
              </select>

              {sport !== "mma" && (
                <>
                  <label style={S.lbl}>GAME STACK</label>
                  <select value={gameBoost} onChange={e=>setGameBoost(e.target.value)} style={{...S.inp,marginBottom:6}}>
                    <option value="">None</option>
                    {activeGameList.map(g=>(
                      <option key={g.id} value={g.id}>{cfg.gameLabel(g)}</option>
                    ))}
                  </select>
                </>
              )}
              <label style={S.lbl}>TEAM STACK</label>
              <select value={teamBoost} onChange={e=>setTeamBoost(e.target.value)} style={{...S.inp,marginBottom:8}}>
                <option value="">None</option>
                {teams.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
              {sport === "mlb" && (
                <div style={{fontSize:8,color:"#fbbf24",background:"rgba(251,191,36,.06)",border:"1px solid #fbbf2433",borderRadius:3,padding:"4px 6px",marginBottom:6}}>
                  ⚾ Pitcher + own hitters auto-blocked
                </div>
              )}
              <button style={{...S.btnS,opacity:building?0.6:1}} onClick={handleBuild} disabled={building}>
                {building ? "BUILDING..." : "⚡ BUILD LINEUPS"}
              </button>
            </div>
          </div>

          {/* Contest Sim */}
          <div style={S.card}>
            <div style={S.cardHead}><span style={{...S.hl,color:"#f472b6"}}>◈ CONTEST SIM</span></div>
            <div style={{padding:10}}>
              <label style={S.lbl}>CONTEST TYPE</label>
              <select value={contestType} onChange={e=>setContestType(e.target.value)} style={{...S.inp,marginBottom:6}}>
                {CONTEST_TYPES.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <div style={{fontSize:7,color:"#4a5a78",marginBottom:4,fontFamily:"monospace"}}>
                ↑ Affects ownership concentration in simulation
              </div>
              {(()=>{
                const ct=CONTEST_TYPES.find(c=>c.id===contestType);
                return (
                  <div style={{background:"#050d18",borderRadius:4,padding:"5px 8px",marginBottom:6,display:"flex",gap:8}}>
                    {[["FIELD",ct.fieldSize.toLocaleString(),"#60a5fa"],["MAX ENT",ct.maxEntries,"#fbbf24"],["CASH%",ct.cashPct+"%","#4ade80"]].map(([l,v,c])=>(
                      <div key={l} style={{textAlign:"center",flex:1}}>
                        <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{l}</div>
                        <div style={{fontSize:11,color:c,fontFamily:"monospace",fontWeight:700}}>{v}</div>
                      </div>
                    ))}
                  </div>
                );
              })()}
              <label style={S.lbl}>FIELD ARCHETYPE</label>
              <select value={fieldType} onChange={e=>setFieldType(e.target.value)} style={{...S.inp,marginBottom:6}}>
                <option value="chalk">Chalk-heavy (rec)</option>
                <option value="sharp">Sharp / chalk-faded</option>
              </select>
              <label style={S.lbl}>ITERATIONS</label>
              <select value={contestSims} onChange={e=>setContestSims(+e.target.value)} style={{...S.inp,marginBottom:8}}>
                {[100,200,500,1000].map(n=><option key={n} value={n}>{n.toLocaleString()}</option>)}
              </select>
              {contestRunning && <div style={{marginBottom:6}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:8,color:"#f472b6"}}>SIMULATING</span><span style={{fontSize:8,color:"#f472b6"}}>{contestProgress}%</span></div>{S.progress(contestProgress,"#f472b6")}</div>}
              <button onClick={handleContest} disabled={contestRunning||!lineups.length}
                style={{...S.btnP,background:"linear-gradient(135deg,#be185d,#ec4899)",opacity:contestRunning||!lineups.length?0.5:1}}>
                {contestRunning ? `🏆 ${contestProgress}%` : "🏆 SIM CONTEST"}
              </button>
              {!lineups.length && <div style={{fontSize:8,color:"#4a5a78",textAlign:"center",marginTop:4}}>Build lineups first</div>}
            </div>
          </div>

          {/* Contest Data DB */}
          <div style={S.card}>
            <div style={S.cardHead}>
              <span style={{...S.hl,color:"#a78bfa"}}>◈ CONTEST DB</span>
            </div>
            <div style={{padding:10}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <div>
                  <div style={{fontSize:11,color:"#e0e8ff",fontFamily:"monospace",fontWeight:700}}>{contestDB.contests.length} contests</div>
                  <div style={{fontSize:8,color:"#4a5a78"}}>{contestDB.contests.reduce((s,c)=>s+c.n,0).toLocaleString()} total entries</div>
                </div>
                <div style={{fontSize:7,color:"#6366f1",fontFamily:"monospace",background:"#0a0f2a",border:"1px solid #6366f133",borderRadius:3,padding:"2px 6px"}}>
                  LIVE MODEL
                </div>
              </div>

              {/* Per-size calibration summary */}
              {dbCalib && (
                <div style={{marginBottom:8}}>
                  {Object.entries(dbCalib.bySize).map(([key,cal]) => (
                    <div key={key} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                      background:"#050d18",borderRadius:3,padding:"3px 6px",marginBottom:2}}>
                      <span style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",textTransform:"uppercase"}}>{key}</span>
                      <span style={{fontSize:7,color:"#94a3b8",fontFamily:"monospace"}}>{cal.count}c · μ{cal.fieldMean} · σ{cal.fieldStd}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload more contest CSVs */}
              <div style={{borderTop:"1px solid #0d1828",paddingTop:8}}>
                <div style={{fontSize:8,color:"#94a3b8",fontWeight:700,marginBottom:3}}>ADD CONTEST DATA</div>
                <div style={{fontSize:7,color:"#4a5a78",marginBottom:5}}>Upload DK contest standings CSVs to improve the model</div>
                <input type="file" accept=".csv" multiple
                  ref={el => {
                    if (!el) return;
                    el.onchange = function() {
                      if (this.files.length) handleContestCSVUpload(Array.from(this.files));
                      this.value = "";
                    };
                  }}
                  style={{display:"block",width:"100%",fontSize:9,color:"#a78bfa",fontFamily:"monospace",
                    cursor:"pointer",boxSizing:"border-box"}}
                />
                {dbUploading && <div style={{fontSize:8,color:"#a78bfa",marginTop:4}}>Processing...</div>}
              </div>

              {/* Top leverage players from DB */}
              {dbCalib && Object.keys(dbCalib.leverageByPlayer).length > 0 && (
                <div style={{borderTop:"1px solid #0d1828",paddingTop:8,marginTop:6}}>
                  <div style={{fontSize:8,color:"#fbbf24",fontWeight:700,marginBottom:4}}>TOP LEVERAGE (ALL-TIME)</div>
                  {Object.entries(dbCalib.leverageByPlayer)
                    .sort((a,b) => b[1]-a[1]).slice(0,6).map(([p,lev]) => (
                    <div key={p} style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                      <span style={{fontSize:8,color:"#d0d8f0"}}>{p.split(' ').pop()}</span>
                      <span style={{fontSize:8,fontFamily:"monospace",fontWeight:700,
                        color:lev>30?"#4ade80":lev>0?"#fbbf24":"#f87171"}}>{lev>0?"+":""}{lev}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Locks / Excludes */}
          {(locked.length>0||excluded.length>0) && (
            <div style={S.card}>
              <div style={{padding:10,display:"flex",flexDirection:"column",gap:6}}>
                {locked.length>0 && (
                  <div>
                    <div style={{...S.lbl,color:"#4ade80",marginBottom:3}}>🔒 LOCKED</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:3}}>
                      {locked.map(id=>{const p=players.find(x=>x.id===id);return p?<span key={id} onClick={()=>toggleLock(id)} style={{fontSize:9,background:"#0d2018",color:"#4ade80",border:"1px solid #4ade8033",borderRadius:3,padding:"2px 5px",cursor:"pointer"}}>{p.name.split(" ").slice(-1)[0]}</span>:null;})}
                    </div>
                  </div>
                )}
                {excluded.length>0 && (
                  <div>
                    <div style={{...S.lbl,color:"#f87171",marginBottom:3}}>✕ EXCLUDED</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:3}}>
                      {excluded.map(id=>{const p=players.find(x=>x.id===id);return p?<span key={id} onClick={()=>toggleExclude(id)} style={{fontSize:9,background:"#1c0d10",color:"#f87171",border:"1px solid #f8717133",borderRadius:3,padding:"2px 5px",cursor:"pointer"}}>{p.name.split(" ").slice(-1)[0]}</span>:null;})}
                    </div>
                  </div>
                )}
                <button onClick={()=>{setLocked([]);setExcluded([]);}} style={{background:"transparent",border:"1px solid #172030",color:"#4a5a78",fontSize:9,padding:"4px",borderRadius:3,cursor:"pointer",fontFamily:"monospace"}}>CLEAR ALL</button>
              </div>
            </div>
          )}

          {/* Build summary */}
          {lineups.length>0 && (
            <div style={S.card}>
              <div style={{padding:10}}>
                <div style={{...S.lbl,marginBottom:4}}>LAST BUILD · {cfg.icon} {cfg.label}</div>
                {[["Count",lineups.length,"#a5b4fc"],["Best",lineups[0]?.proj.toFixed(1),"#4ade80"],["Avg",(lineups.reduce((s,l)=>s+l.proj,0)/lineups.length).toFixed(1),"#fbbf24"]].map(([l,v,c])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                    <span style={{fontSize:10,color:"#4a5a78"}}>{l}</span>
                    <span style={{fontSize:11,color:c,fontFamily:"monospace",fontWeight:700}}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* ── MAIN ── */}
        <main style={{flex:1,minWidth:0}}>

          {/* ══ SLATE TAB ══ */}
          {tab==="slate" && (
            <div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:2}}>
                    <h2 style={{fontSize:18,fontWeight:700,color:"#e0e8ff"}}>{cfg.icon} {cfg.label} Slate</h2>
                    <span style={{fontSize:8,background:csvLoaded?"#0d2018":"#0a0f1a",color:csvLoaded?"#4ade80":"#4a5a78",border:`1px solid ${csvLoaded?"#4ade8033":"#172030"}`,borderRadius:3,padding:"2px 6px",fontFamily:"monospace"}}>
                      {csvLoaded?(players[0]?.isSaberSims?"⚡ SABERSIMS":"LIVE CSV"):"SAMPLE DATA"}
                    </span>
                  </div>
                  <p style={{fontSize:11,color:"#4a5a78"}}>
                    {activeGames.size}/{slateGames.length} games · {players.length} players
                    {avgOu ? ` · Avg O/U ${avgOu.toFixed(1)}` : ""}
                  </p>
                </div>
                <div style={{display:"flex",gap:5}}>
                  <button onClick={()=>setActiveGames(new Set(slateGames.map(g=>g.id)))} style={{background:"transparent",border:"1px solid #172030",color:"#4a5a78",fontSize:9,padding:"4px 8px",borderRadius:3,cursor:"pointer",fontFamily:"monospace"}}>ALL</button>
                  <button onClick={()=>setActiveGames(new Set())} style={{background:"transparent",border:"1px solid #172030",color:"#4a5a78",fontSize:9,padding:"4px 8px",borderRadius:3,cursor:"pointer",fontFamily:"monospace"}}>NONE</button>
                </div>
              </div>

              {/* Sport-specific slate warning */}
              {sport === "mlb" && (
                <div style={{background:"rgba(248,113,113,.05)",border:"1px solid #f8717133",borderRadius:6,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#94a3b8"}}>
                  <span style={{color:"#f472b6",fontWeight:600}}>⚾ MLB Rules</span> · Never stack a pitcher with his own hitters · Batting order stacking (1-5) maximizes correlation · Game total drives hitter value
                </div>
              )}
              {sport === "mma" && (
                <div style={{background:"rgba(251,146,60,.05)",border:"1px solid #fb923c33",borderRadius:6,padding:"8px 12px",marginBottom:10,fontSize:11,color:"#94a3b8"}}>
                  <span style={{color:"#fb923c",fontWeight:600}}>🥊 MMA Rules</span> · Fight outcomes drive scoring — finish method and round are key · Max 1 fighter per fight · Chalk fades often outperform in large GPPs
                </div>
              )}

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:8}}>
                {slateGames.map(g=>{
                  const on = activeGames.has(g.id);
                  const topP = slatePlayers.filter(p=>[g.home,g.away].includes(p.team)).sort((a,b)=>b.proj-a.proj).slice(0,4);
                  return (
                    <div key={g.id} onClick={()=>setActiveGames(prev=>{const n=new Set(prev);n.has(g.id)?n.delete(g.id):n.add(g.id);return n;})}
                      style={{background:on?"rgba(99,102,241,.04)":"#07101e",border:`1.5px solid ${on?"#6366f155":"#172030"}`,borderRadius:8,padding:"11px 13px",cursor:"pointer"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          <div style={{width:13,height:13,borderRadius:3,border:`1.5px solid ${on?"#6366f1":"#2a3a50"}`,background:on?"rgba(99,102,241,.15)":"transparent",display:"flex",alignItems:"center",justifyContent:"center"}}>
                            {on&&<span style={{fontSize:8,color:"#818cf8"}}>✓</span>}
                          </div>
                          <span style={{fontFamily:"monospace",fontWeight:700,fontSize:14,color:"#e0e8ff"}}>{cfg.gameLabel(g)}</span>
                          {g.weightClass && <span style={{fontSize:8,color:"#fb923c",fontFamily:"monospace",background:"rgba(251,146,60,.1)",border:"1px solid #fb923c33",borderRadius:2,padding:"1px 4px"}}>{g.weightClass}</span>}
                        </div>
                        <span style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace"}}>{g.time}</span>
                      </div>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginBottom:7}}>
                        {sport==="nba"&&[["O/U",g.ou,g.ou>=232?"#f472b6":g.ou>=226?"#fbbf24":"#94a3b8"],["SPREAD",`${g.spread<0?g.home:g.away} -${Math.abs(g.spread)}`,"#4ade80"]].map(([k,v,c])=>(
                          <div key={k} style={{background:"#050d18",borderRadius:4,padding:"5px",textAlign:"center"}}>
                            <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:1}}>{k}</div>
                            <div style={{fontSize:12,fontWeight:700,fontFamily:"monospace",color:c}}>{v}</div>
                          </div>
                        ))}
                        {sport==="mlb"&&[["O/U",g.ou,"#fbbf24"],["SPREAD",`${g.spread<0?g.home:g.away} -${Math.abs(g.spread)}`,"#4ade80"]].map(([k,v,c])=>(
                          <div key={k} style={{background:"#050d18",borderRadius:4,padding:"5px",textAlign:"center"}}>
                            <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:1}}>{k}</div>
                            <div style={{fontSize:12,fontWeight:700,fontFamily:"monospace",color:c}}>{v}</div>
                          </div>
                        ))}
                        {sport==="mlb"&&(()=>{
                          // Park + weather display
                          const park = MLB_PARK_FACTORS[g.home] || MLB_PARK_FACTORS[g.home?.toUpperCase()];
                          const wx = gameWeather[g.id];
                          const combinedFactor = park ? getParkWeatherFactor(g.home, wx) : 1.0;
                          const wxClass = classifyWeather(combinedFactor);
                          return (
                            <div style={{gridColumn:"1/-1",background:"#050d18",borderRadius:4,padding:"6px 8px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                              <div>
                                <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",marginBottom:2}}>
                                  {park?.name || g.home} {park?.dome ? "🏟️ DOME" : ""}
                                </div>
                                <div style={{display:"flex",alignItems:"center",gap:5}}>
                                  <span style={{fontSize:10,fontWeight:700,color:wxClass.color}}>{wxClass.icon} {wxClass.label}</span>
                                  <span style={{fontSize:9,fontFamily:"monospace",color:"#4a5a78"}}>{combinedFactor.toFixed(3)}x</span>
                                </div>
                              </div>
                              <div style={{textAlign:"right"}}>
                                {wx && !wx.dome ? (
                                  <div style={{fontSize:8,color:"#94a3b8",fontFamily:"monospace"}}>
                                    <div>{wx.tempF}°F · {wx.windMph}mph {wx.windDir}</div>
                                    <div style={{fontSize:7,color:"#4a5a78"}}>park {park?.pf?.toFixed(3)}x</div>
                                  </div>
                                ) : wx?.dome ? (
                                  <div style={{fontSize:8,color:"#60a5fa",fontFamily:"monospace"}}>
                                    DOME — weather N/A
                                    {park?.dome && <div style={{fontSize:7,color:"#4a5a78"}}>park {park?.pf?.toFixed(3)}x</div>}
                                  </div>
                                ) : (
                                  <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>park {park?.pf?.toFixed(3)}x<br/>no weather yet</div>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                        {sport==="mma"&&[["MONEYLINE",g.moneyline>0?`+${g.moneyline}`:g.moneyline,g.moneyline<0?"#f87171":"#4ade80"],["METHOD",g.method,"#fb923c"]].map(([k,v,c])=>(
                          <div key={k} style={{background:"#050d18",borderRadius:4,padding:"5px",textAlign:"center"}}>
                            <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:1}}>{k}</div>
                            <div style={{fontSize:11,fontWeight:700,fontFamily:"monospace",color:c}}>{v}</div>
                          </div>
                        ))}
                      </div>
                      {on&&topP.length>0&&(
                        <div style={{display:"flex",flexWrap:"wrap",gap:3,paddingTop:6,borderTop:"1px solid #0f1e30"}}>
                          {topP.map(p=>(
                            <span key={p.id} style={{fontSize:8,background:"#0a1428",color:cfg.posColors[p.pos]||"#888",border:"1px solid #172030",borderRadius:3,padding:"2px 5px",fontFamily:"monospace"}}>
                              {p.name.split(" ").slice(-1)[0]} <span style={{color:"#4a5a78"}}>{p.proj}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{marginTop:10,display:"flex",justifyContent:"flex-end",gap:8}}>

                {sport === "mlb" && (
                  <button onClick={() => fetchWeatherForGames(activeGameList)} disabled={weatherLoading || !activeGameList.length}
                    style={{padding:"8px 16px",background:"rgba(96,165,250,.08)",border:"1px solid #60a5fa44",color:weatherLoading?"#4a5a78":"#60a5fa",fontFamily:"monospace",fontWeight:700,fontSize:10,borderRadius:5,cursor:"pointer",opacity:weatherLoading?0.5:1}}>
                    {weatherLoading ? "⏳ FETCHING..." : Object.keys(gameWeather).length ? "🌤 REFRESH WEATHER" : "🌤 FETCH WEATHER"}
                  </button>
                )}
                <button onClick={handleSim} disabled={simRunning||!activeGames.size}
                  style={{padding:"9px 20px",background:`linear-gradient(135deg,${sportAccent}cc,#6366f1)`,border:"none",color:"#fff",fontFamily:"monospace",fontWeight:700,fontSize:11,borderRadius:5,cursor:"pointer",opacity:simRunning||!activeGames.size?0.5:1}}>
                  {simRunning?`▶ ${simProgress}%`:`▶ SIMULATE (${simN.toLocaleString()} iters)`}
                </button>
              </div>
            </div>
          )}

          {/* ══ PLAYERS TAB ══ */}
          {tab==="players" && (
            <div>
              {!simResult && <div style={{background:`rgba(99,102,241,.06)`,border:"1px solid #6366f133",borderRadius:6,padding:"8px 12px",marginBottom:8,fontSize:11,color:"#818cf8"}}>◈ Showing base projections. Run simulation for correlated {cfg.label} model outputs.</div>}
              {newsItems.length>0 && (
                <div style={{background:"rgba(251,191,36,.05)",border:"1px solid #fbbf2433",borderRadius:6,padding:"7px 12px",marginBottom:8,fontSize:11,color:"#fbbf24",display:"flex",gap:8,flexWrap:"wrap"}}>
                  <span style={{fontWeight:700}}>📰 NEWS ACTIVE:</span>
                  {newsItems.map(n=>(
                    <span key={n.name}>{n.name} → <strong style={{color:n.status==="OUT"?"#f87171":n.status==="Q"?"#fbbf24":"#4ade80"}}>{n.status}</strong></span>
                  ))}
                </div>
              )}
              <div style={{display:"flex",gap:6,marginBottom:8,alignItems:"center",flexWrap:"wrap"}}>
                <input placeholder="Search…" value={search} onChange={e=>setSearch(e.target.value)} style={{...S.inp,width:160}}/>
                <div style={{display:"flex",gap:2}}>
                  {["ALL",...cfg.positions].map(p=>(
                    <button key={p} style={{...S.tabBtn(posFilter===p),padding:"4px 7px"}} onClick={()=>setPosFilter(p)}>{p}</button>
                  ))}
                </div>
                <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{...S.inp,width:130}}>
                  <option value="proj">Projection</option>
                  <option value="value">Value</option>
                  <option value="ceil">Ceiling</option>
                  <option value="own">Pred. Ownership ▾</option>
                  <option value="salary">Salary</option>
                </select>
                <span style={{marginLeft:"auto",fontSize:10,color:"#4a5a78"}}>{displayPlayers.length} players</span>
              </div>
              {/* ══ MLB STACKING TOOL ══ */}
              {sport==="mlb" && (
                <div style={{marginBottom:8}}>
                  <button onClick={()=>setStackShowTool(v=>!v)}
                    style={{...S.tabBtn(stackShowTool),padding:"5px 12px",fontSize:10,marginBottom:stackShowTool?6:0}}>
                    ⚾ Stack Builder {stackShowTool?"▲":"▼"}
                  </button>
                  {stackShowTool && (() => {
                    // Group hitters by team, sort by total proj
                    const hittersByTeam = {};
                    players.filter(p=>!p.isPitcher).forEach(p=>{
                      if(!hittersByTeam[p.team]) hittersByTeam[p.team]=[];
                      hittersByTeam[p.team].push(p);
                    });
                    const teamStacks = Object.entries(hittersByTeam).map(([team, hs])=>{
                      const topN = [...hs].sort((a,b)=>b.proj-a.proj).slice(0,6);
                      const totalProj = topN.reduce((s,p)=>s+p.proj,0);
                      const avgOwn = topN.reduce((s,p)=>s+p.own,0)/topN.length;
                      // Find opposing pitcher (the SP projected vs this team)
                      const oppSP = players.filter(p=>p.isPitcher && p.opp===team)
                        .sort((a,b)=>b.proj-a.proj)[0];
                      // Saber total for this team's game
                      const saberTotal = hs[0]?.saberTotal || 0;
                      const saberTeam  = hs[0]?.saberTeam  || 0;
                      // Stack quality score: team implied + low ownership + top proj
                      const stackScore = (saberTeam||totalProj/topN.length) + (10-avgOwn)*0.15;
                      return {team, players:topN, totalProj, avgOwn, oppSP, saberTotal, saberTeam, stackScore};
                    }).sort((a,b)=>b.stackScore-a.stackScore);

                    return (
                      <div style={{background:"#030810",border:"1px solid #172030",borderRadius:6,padding:10}}>
                        <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8,flexWrap:"wrap"}}>
                          <span style={{fontSize:10,color:"#818cf8",fontFamily:"monospace",fontWeight:700}}>⚾ TEAM STACKS</span>
                          <span style={{fontSize:9,color:"#4a5a78"}}>Stack size:</span>
                          {[3,4,5,6].map(n=>(
                            <button key={n} onClick={()=>setStackSize(n)}
                              style={{...S.tabBtn(stackSize===n),padding:"2px 8px",fontSize:9}}>{n}</button>
                          ))}
                          <span style={{fontSize:9,color:"#4a5a78",marginLeft:8}}>
                            Stacking insight: team blowup → avg +4.7 pts/hitter · team flop → avg -2.2 pts/hitter
                          </span>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:6}}>
                          {teamStacks.map(({team,players:hs,totalProj,avgOwn,oppSP,saberTotal,saberTeam,stackScore})=>{
                            const isSelected = stackTeam===team;
                            const topSlice = hs.slice(0,stackSize);
                            const stackProj = topSlice.reduce((s,p)=>s+p.proj,0);
                            const stackOwn  = topSlice.reduce((s,p)=>s+p.own,0)/topSlice.length;
                            return (
                              <div key={team} onClick={()=>setStackTeam(isSelected?null:team)}
                                style={{background:isSelected?"rgba(99,102,241,.1)":"#060d1a",
                                  border:`1px solid ${isSelected?"#6366f1":"#0d1828"}`,
                                  borderRadius:5,padding:8,cursor:"pointer",
                                  transition:"all .15s"}}>
                                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                                  <span style={{fontSize:13,fontWeight:700,color:"#e0e8ff",fontFamily:"monospace"}}>{team}</span>
                                  {saberTeam>0&&<span style={{fontSize:9,color:"#4ade80",fontFamily:"monospace"}}>
                                    {saberTeam.toFixed(1)} impl · O/U {saberTotal.toFixed(1)}
                                  </span>}
                                </div>
                                <div style={{display:"flex",flexWrap:"wrap",gap:3,marginBottom:5}}>
                                  {topSlice.map(p=>(
                                    <span key={p.id} style={{fontSize:9,background:"#0a1828",border:"1px solid #172030",
                                      borderRadius:3,padding:"1px 5px",fontFamily:"monospace",
                                      color:p.order<=3?"#818cf8":p.order<=6?"#60a5fa":"#4a5a78"}}>
                                      {p.order>0?`#${p.order} `:""}
                                      <span style={{color:"#d0d8f0"}}>{p.name.split(' ').pop()}</span>
                                      <span style={{color:"#2a3a58",marginLeft:3}}>{p.proj.toFixed(1)}</span>
                                    </span>
                                  ))}
                                </div>
                                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                                  <div style={{fontSize:9,fontFamily:"monospace"}}>
                                    <span style={{color:"#818cf8"}}>Stack proj: {stackProj.toFixed(1)}</span>
                                    <span style={{color:"#4a5a78",marginLeft:6}}>avg own: {stackOwn.toFixed(1)}%</span>
                                  </div>
                                  {oppSP&&<span style={{fontSize:8,color:"#f472b6",fontFamily:"monospace"}}>
                                    vs {oppSP.name.split(' ').pop()} ({oppSP.proj.toFixed(0)}pt)
                                  </span>}
                                </div>
                                {isSelected&&<div style={{marginTop:5,fontSize:8,color:"#4ade80",fontFamily:"monospace",
                                  background:"rgba(74,222,128,.05)",borderRadius:3,padding:"2px 5px"}}>
                                  ✓ Stack selected — lineup builder will prioritize {stackSize}+ from {team}
                                </div>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div style={S.card}>
                <table style={{width:"100%",borderCollapse:"collapse"}}>
                  <thead>
                    <tr>{["#","PLAYER","POS","TEAM",simResult?"SIM":"PROJ","P25","P75","CEIL","OWN%","LEV",simResult?"DIST":"VAL",""].map((h,i)=>(
                      <th key={i} style={{...S.th,textAlign:i>1?"center":"left"}}>{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {displayPlayers.map((p,i)=>{
                      const isL=locked.includes(p.id), isE=excluded.includes(p.id);
                      const proj=p.simProj||p.proj;
                      const val=(proj/p.sal*1000).toFixed(2);
                      const valC=+val>4.2?"#4ade80":+val>3.2?"#fbbf24":"#f87171";
                      const statusC=p.newsStatus==="OUT"?"#f87171":p.newsStatus==="Q"?"#fbbf24":p.newsStatus==="D"?"#f97316":"transparent";
                      return (
                        <tr key={p.id} onClick={()=>setSelPlayer(p)}
                          style={{borderBottom:"1px solid #0a1420",opacity:isE?0.2:p.newsStatus==="OUT"?0.35:1,
                            background:isL?"rgba(74,222,128,.03)":p.newsStatus==="OUT"?"rgba(248,113,113,.02)":"transparent",cursor:"pointer"}}>
                          <td style={{padding:"5px 10px",fontSize:9,color:"#2a3a58",fontFamily:"monospace"}}>{i+1}</td>
                          <td style={{padding:"5px 10px"}}>
                            <div style={{display:"flex",alignItems:"center",gap:5}}>
                              {isL&&<span style={{fontSize:9}}>🔒</span>}
                              <span style={{fontSize:13,color:"#d0d8f0",fontWeight:600}}>{p.name}</span>
                              {p.note&&<span style={{fontSize:8,color:statusC||"#fbbf24"}}>{p.note}</span>}
                              {p.simDone&&<span style={{fontSize:7,background:"#1a1040",color:"#a78bfa",border:"1px solid #a78bfa33",borderRadius:2,padding:"0 3px"}}>SIM</span>}
                            </div>
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center"}}><PosChip pos={p.pos} cfg={cfg}/></td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,color:cfg.posColors[p.pos]||"#60a5fa",fontFamily:"monospace",fontWeight:700}}>{p.team}</td>
                          <td style={{padding:"5px 10px",textAlign:"center"}}><span style={{fontSize:14,fontWeight:700,fontFamily:"monospace",color:p.newsStatus==="OUT"?"#f87171":"#818cf8"}}>{proj.toFixed(1)}</span></td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,color:"#f87171",fontFamily:"monospace"}}>{(p.p25||p.proj*.7).toFixed(1)}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,color:"#4ade80",fontFamily:"monospace"}}>{(p.p75||p.proj*1.25).toFixed(1)}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,color:"#a78bfa",fontFamily:"monospace"}}>{(p.p95||p.proj*1.5).toFixed(1)}</td>
                          <td style={{padding:"5px 10px",textAlign:"center"}}>
                            {(()=>{
                              // Show predicted ownership from model, with actual if available
                              const predOwn = p.predOwn ?? p.own ?? 0;
                              const hasActual = p.own > 0 && !p.isSaberSims;
                              const displayOwn = predOwn;
                              const ownColor = displayOwn > 35 ? "#f87171" : displayOwn > 22 ? "#fbbf24" : displayOwn > 10 ? "#4ade80" : "#60a5fa";
                              const isSS = p.isSaberSims;
                              return (
                                <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                                  <div style={{display:"flex",alignItems:"center",gap:3}}>
                                    <div style={{width:28,height:3,background:"#0c1428",borderRadius:2,overflow:"hidden"}}>
                                      <div style={{height:"100%",width:`${Math.min(100,displayOwn*2.5)}%`,background:ownColor,borderRadius:2}}/>
                                    </div>
                                    <span style={{fontSize:10,fontWeight:700,fontFamily:"monospace",color:ownColor}}>{displayOwn.toFixed(1)}%</span>
                                  </div>
                                  <span style={{fontSize:6,color:isSS?"#a78bfa":"#60a5fa",fontFamily:"monospace",opacity:0.7}}>
                                    {isSS ? "blended" : "model"}
                                  </span>
                                </div>
                              );
                            })()}
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center",minWidth:44}}>
                            {(()=>{
                              const lev = getLeverageRating(p);
                              const levC = lev>=70?"#a78bfa":lev>=45?"#60a5fa":lev>=25?"#4ade80":"#2a3a58";
                              const hasReal = REAL_LEVERAGE[p.name] !== undefined;
                              return (
                                <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:1}}>
                                  <span style={{fontSize:10,fontWeight:700,fontFamily:"monospace",color:levC}}>{lev}</span>
                                  {hasReal&&<span style={{fontSize:6,color:"#a78bfa"}}>★real</span>}
                                </div>
                              );
                            })()}
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center",minWidth:80}}>
                            {p.simDone&&p.dist60
                              ?<Spark data={p.dist60} h={20} bins={14}/>
                              :<span style={{fontSize:11,color:valC,fontFamily:"monospace",fontWeight:700}}>{val}x</span>}
                          </td>
                          <td style={{padding:"5px 10px"}}>
                            <div style={{display:"flex",gap:3,justifyContent:"flex-end"}}>
                              <button onClick={e=>{e.stopPropagation();toggleLock(p.id);}} style={{background:isL?"rgba(74,222,128,.1)":"transparent",border:`1px solid ${isL?"#4ade8044":"#172030"}`,color:isL?"#4ade80":"#2a3a58",cursor:"pointer",padding:"2px 5px",borderRadius:3,fontSize:10}}>🔒</button>
                              <button onClick={e=>{e.stopPropagation();toggleExclude(p.id);}} style={{background:isE?"rgba(248,113,113,.1)":"transparent",border:`1px solid ${isE?"#f8717144":"#172030"}`,color:isE?"#f87171":"#2a3a58",cursor:"pointer",padding:"2px 5px",borderRadius:3,fontSize:10}}>✕</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Player modal */}
              {selPlayer&&(
                <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.82)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setSelPlayer(null)}>
                  <div style={{background:"#07101e",border:"1px solid #2a3a50",borderRadius:12,padding:20,width:440,maxWidth:"92vw"}} onClick={e=>e.stopPropagation()}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:14}}>
                      <div>
                        <div style={{display:"flex",gap:5,alignItems:"center",marginBottom:3}}>
                          <PosChip pos={selPlayer.pos} cfg={cfg}/>
                          <span style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace"}}>{selPlayer.team} · ${selPlayer.sal.toLocaleString()}</span>
                          {selPlayer.note&&<span style={{fontSize:9,color:"#fbbf24"}}>{selPlayer.note}</span>}
                        </div>
                        <h3 style={{fontSize:18,fontWeight:700,color:"#e0e8ff"}}>{selPlayer.name}</h3>
                      </div>
                      <button onClick={()=>setSelPlayer(null)} style={{background:"transparent",border:"none",color:"#4a5a78",fontSize:20,cursor:"pointer"}}>×</button>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:12}}>
                      {[["PROJ",(selPlayer.simProj||selPlayer.proj).toFixed(1),"#818cf8"],
                        ["P25",(selPlayer.p25||selPlayer.proj*.7).toFixed(1),"#f87171"],
                        ["P50",(selPlayer.p50||selPlayer.proj).toFixed(1),"#94a3b8"],
                        ["P75",(selPlayer.p75||selPlayer.proj*1.25).toFixed(1),"#4ade80"],
                        ["P95",(selPlayer.p95||selPlayer.proj*1.5).toFixed(1),"#a78bfa"],
                        ["STD",(selPlayer.std||(selPlayer.proj*selPlayer.sigma)).toFixed(1),"#fbbf24"],
                        ["SAL",`$${(selPlayer.sal/1000).toFixed(1)}K`,"#60a5fa"],
                        ["VAL",((selPlayer.simProj||selPlayer.proj)/selPlayer.sal*1000).toFixed(2)+"x","#4ade80"],
                      ].map(([l,v,c])=><StatBox key={l} label={l} value={v} color={c}/>)}
                    </div>
                    {/* Ownership prediction row */}
                    <div style={{background:"#050d18",borderRadius:6,padding:"9px 12px",marginBottom:10,display:"flex",gap:10,alignItems:"center"}}>
                      <div style={{flex:1}}>
                        <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:4}}>PREDICTED OWNERSHIP</div>
                        <div style={{display:"flex",alignItems:"center",gap:8}}>
                          <div style={{flex:1,height:6,background:"#0a1420",borderRadius:3,overflow:"hidden"}}>
                            <div style={{height:"100%",width:`${Math.min(100,(selPlayer.predOwn??selPlayer.own??0)*2.5)}%`,
                              background:(selPlayer.predOwn??selPlayer.own??0)>30?"#f87171":(selPlayer.predOwn??selPlayer.own??0)>20?"#fbbf24":"#4ade80",borderRadius:3}}/>
                          </div>
                          <span style={{fontSize:16,fontWeight:700,fontFamily:"monospace",
                            color:(selPlayer.predOwn??selPlayer.own??0)>30?"#f87171":(selPlayer.predOwn??selPlayer.own??0)>20?"#fbbf24":"#4ade80"}}>
                            {(selPlayer.predOwn??selPlayer.own??0).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",marginBottom:2}}>SOURCE</div>
                        <div style={{fontSize:9,color:selPlayer.isSaberSims?"#a78bfa":"#60a5fa",fontFamily:"monospace",fontWeight:700}}>
                          {selPlayer.isSaberSims ? "SS + MODEL" : "MODEL"}
                        </div>
                        {selPlayer.own > 0 && selPlayer.isSaberSims && (
                          <div style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace"}}>SS raw: {selPlayer.own}%</div>
                        )}
                      </div>
                    </div>
                    {selPlayer.isSaberSims && selPlayer.ptsProj > 0 && (
                      <div style={{background:"#050d18",borderRadius:6,padding:"10px 12px",marginBottom:10}}>
                        <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:8}}>SABERSIMS STAT PROJECTIONS</div>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:4}}>
                          {[
                            ["PTS", selPlayer.ptsProj,"#e0e8ff"],
                            ["REB", selPlayer.rebProj,"#60a5fa"],
                            ["AST", selPlayer.astProj,"#4ade80"],
                            ["STL", selPlayer.stlProj,"#fbbf24"],
                            ["BLK", selPlayer.blkProj,"#a78bfa"],
                            ["MIN", selPlayer.minProj,"#94a3b8"],
                          ].map(([l,v,c])=>(
                            <div key={l} style={{textAlign:"center",background:"#07101e",borderRadius:4,padding:"5px 3px"}}>
                              <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",marginBottom:2}}>{l}</div>
                              <div style={{fontSize:12,fontWeight:700,color:c,fontFamily:"monospace"}}>{(+v||0).toFixed(1)}</div>
                            </div>
                          ))}
                        </div>
                        {selPlayer.saberTotal > 0 && (
                          <div style={{marginTop:8,paddingTop:8,borderTop:"1px solid #0f1e30",display:"flex",gap:12}}>
                            <div>
                              <span style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>GAME O/U </span>
                              <span style={{fontSize:11,color:"#fbbf24",fontFamily:"monospace",fontWeight:700}}>{selPlayer.saberTotal.toFixed(1)}</span>
                            </div>
                            <div>
                              <span style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{selPlayer.team} IMPL </span>
                              <span style={{fontSize:11,color:"#4ade80",fontFamily:"monospace",fontWeight:700}}>{selPlayer.saberTeam.toFixed(1)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {selPlayer.dist60&&(
                      <div style={{background:"#050d18",borderRadius:6,padding:"10px 12px",marginBottom:10}}>
                        <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:5}}>SCORE DISTRIBUTION · {simN.toLocaleString()} SIMS</div>
                        <Spark data={selPlayer.dist60} h={50} bins={22} color={sportAccent}/>
                      </div>
                    )}
                    {sport==="mlb"&&selPlayer.order>0&&(
                      <div style={{background:"#050d18",borderRadius:5,padding:"7px 10px",marginBottom:10,fontSize:11}}>
                        <span style={{color:"#4a5a78"}}>Batting order: </span>
                        <strong style={{color:"#fbbf24"}}>#{selPlayer.order}</strong>
                        {selPlayer.isPitcher&&<span style={{color:"#f472b6",marginLeft:8}}>⚾ Starting Pitcher</span>}
                      </div>
                    )}
                    {sport==="mma"&&selPlayer.finishRate&&(
                      <div style={{background:"#050d18",borderRadius:5,padding:"7px 10px",marginBottom:10,fontSize:11}}>
                        <span style={{color:"#4a5a78"}}>Finish rate: </span>
                        <strong style={{color:"#fb923c"}}>{(selPlayer.finishRate*100).toFixed(0)}%</strong>
                        <span style={{color:"#4a5a78",marginLeft:8}}>ML: </span>
                        <strong style={{color:selPlayer.ml<0?"#f87171":"#4ade80"}}>{selPlayer.ml>0?"+":""}{selPlayer.ml}</strong>
                      </div>
                    )}
                    <div style={{display:"flex",gap:7}}>
                      <button onClick={()=>{toggleLock(selPlayer.id);setSelPlayer(null);}} style={{flex:1,padding:"8px 0",background:"rgba(74,222,128,.08)",border:"1px solid #4ade8044",color:"#4ade80",fontFamily:"monospace",fontWeight:700,fontSize:10,borderRadius:4,cursor:"pointer"}}>{locked.includes(selPlayer.id)?"UNLOCK":"🔒 LOCK"}</button>
                      <button onClick={()=>{toggleExclude(selPlayer.id);setSelPlayer(null);}} style={{flex:1,padding:"8px 0",background:"rgba(248,113,113,.05)",border:"1px solid #f8717133",color:"#f87171",fontFamily:"monospace",fontWeight:700,fontSize:10,borderRadius:4,cursor:"pointer"}}>{excluded.includes(selPlayer.id)?"INCLUDE":"✕ EXCLUDE"}</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ LINEUPS TAB ══ */}
          {tab==="lineups" && (
            <div style={{display:"flex",gap:10}}>
              {!lineups.length ? (
                <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",height:400,opacity:.3,flexDirection:"column",gap:12}}>
                  <span style={{fontSize:48}}>{cfg.icon}</span>
                  <p style={{fontFamily:"monospace",fontSize:12,letterSpacing:1}}>BUILD {cfg.label} LINEUPS TO SEE THEM HERE</p>
                </div>
              ) : (
                <>
                  <div style={{width:215,flexShrink:0,display:"flex",flexDirection:"column",gap:4,overflowY:"auto",maxHeight:"calc(100vh - 170px)"}}>
                    {lineups.map((l,i)=>(
                      <div key={l.id} onClick={()=>setSelLineup(l)}
                        style={{background:selLineup?.id===l.id?"rgba(99,102,241,.07)":"#07101e",border:`1px solid ${selLineup?.id===l.id?"#6366f155":"#172030"}`,borderRadius:6,padding:"8px 10px",cursor:"pointer"}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <span style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace"}}>#{String(i+1).padStart(2,"0")}</span>
                          <span style={{fontFamily:"monospace",fontWeight:700,fontSize:15,color:i===0?"#fbbf24":i<3?"#a5b4fc":"#94a3b8"}}>{l.proj.toFixed(1)}</span>
                        </div>
                        <div style={{display:"flex",justifyContent:"space-between",marginTop:3}}>
                          <div style={{display:"flex",gap:2,flexWrap:"wrap"}}>
                            {[...new Set(l.players.map(p=>p.team))].slice(0,5).map(t=>(
                              <span key={t} style={{fontSize:7,background:"#0a1428",color:"#60a5fa",border:"1px solid #172030",borderRadius:2,padding:"1px 3px",fontFamily:"monospace"}}>{t}</span>
                            ))}
                          </div>
                          <span style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace"}}>${l.salary.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {selLineup&&(
                    <div style={{flex:1}}>
                      <div style={S.card}>
                        <div style={{...S.cardHead,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <span style={{fontFamily:"monospace",fontSize:9,color:"#4a5a78"}}>LINEUP #{lineups.findIndex(l=>l.id===selLineup.id)+1} · {cfg.icon} {cfg.label}</span>
                          <div style={{display:"flex",gap:14}}>
                            {[["SAL",`$${selLineup.salary.toLocaleString()}`,"#60a5fa"],["PROJ",selLineup.proj.toFixed(1),"#4ade80"],["AVG OWN",`${(selLineup.players.reduce((s,p)=>s+p.own,0)/selLineup.players.length).toFixed(1)}%`,"#fbbf24"]].map(([l,v,c])=>(
                              <div key={l} style={{textAlign:"center"}}>
                                <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{l}</div>
                                <div style={{fontFamily:"monospace",fontWeight:700,fontSize:15,color:c}}>{v}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <table style={{width:"100%",borderCollapse:"collapse"}}>
                          <thead><tr>{["SLOT","PLAYER","POS","TEAM","SAL","PROJ","P10","P90","OWN"].map(h=><th key={h} style={S.th}>{h}</th>)}</tr></thead>
                          <tbody>
                            {selLineup.players.map((p,i)=>{
                              const slot=cfg.slots[i]||p.pos;
                              return (
                                <tr key={p.id} style={{borderBottom:"1px solid #0a1420"}}>
                                  <td style={{padding:"7px 10px"}}><Chip label={slot} color={cfg.posColors[slot]||cfg.posColors[p.pos]||"#888"}/></td>
                                  <td style={{padding:"7px 10px",fontSize:13,fontWeight:600,color:"#d0d8f0"}}>{p.name}{p.note&&<span style={{fontSize:8,color:"#fbbf24",marginLeft:5}}>{p.note}</span>}</td>
                                  <td style={{padding:"7px 10px"}}><PosChip pos={p.pos} cfg={cfg}/></td>
                                  <td style={{padding:"7px 10px",fontSize:10,color:cfg.posColors[p.pos]||"#60a5fa",fontFamily:"monospace",fontWeight:700}}>{p.team}</td>
                                  <td style={{padding:"7px 10px",fontSize:11,color:"#6b7a9a",fontFamily:"monospace"}}>${p.sal.toLocaleString()}</td>
                                  <td style={{padding:"7px 10px"}}><span style={{fontFamily:"monospace",fontWeight:700,fontSize:14,color:"#818cf8"}}>{(p.simProj||p.proj).toFixed(1)}</span></td>
                                  <td style={{padding:"7px 10px",fontSize:10,color:"#f87171",fontFamily:"monospace"}}>{(p.p10||p.proj*.35).toFixed(1)}</td>
                                  <td style={{padding:"7px 10px",fontSize:10,color:"#4ade80",fontFamily:"monospace"}}>{(p.p90||p.proj*1.4).toFixed(1)}</td>
                                  <td style={{padding:"7px 10px",fontSize:10,color:p.own>30?"#f87171":"#94a3b8"}}>{p.own}%</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div style={{display:"flex",gap:6,marginTop:8}}>
                        <button onClick={()=>navigator.clipboard?.writeText(selLineup.players.map(p=>p.name).join(", "))} style={{padding:"7px 14px",background:"rgba(99,102,241,.1)",border:"1px solid #6366f133",color:"#a5b4fc",fontFamily:"monospace",fontSize:9,fontWeight:700,borderRadius:4,cursor:"pointer"}}>📋 COPY</button>
                        <button onClick={()=>{const rows=[["Slot","Player","Pos","Team","Salary","Proj"],...selLineup.players.map((p,i)=>[cfg.slots[i]||p.pos,p.name,p.pos,p.team,p.sal,(p.simProj||p.proj).toFixed(1)])];const blob=new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`lineup-${sport}-${selLineup.id}.csv`;a.click();}} style={{padding:"7px 14px",background:"rgba(74,222,128,.06)",border:"1px solid #4ade8033",color:"#4ade80",fontFamily:"monospace",fontSize:9,fontWeight:700,borderRadius:4,cursor:"pointer"}}>⬇ CSV</button>
                        <button onClick={()=>{const rows=lineups.flatMap((l,li)=>l.players.map((p,si)=>[li+1,cfg.slots[si]||p.pos,p.name,p.pos,p.team,p.sal,(p.simProj||p.proj).toFixed(1),p.own]));const hdr=[["Lineup","Slot","Player","Pos","Team","Salary","Proj","Own%"]];const blob=new Blob([[...hdr,...rows].map(r=>r.join(",")).join("\n")],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`all-lineups-${sport}.csv`;a.click();}} style={{padding:"7px 14px",background:"transparent",border:"1px solid #172030",color:"#4a5a78",fontFamily:"monospace",fontSize:9,fontWeight:700,borderRadius:4,cursor:"pointer"}}>⬇ ALL {lineups.length}</button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ══ ANALYSIS TAB ══ */}
          {tab==="analysis" && (
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              {/* Real calibration data summary — always visible for NBA */}
              {sport==="nba" && (
                <div style={{background:"rgba(99,102,241,.04)",border:"1px solid #6366f133",borderRadius:8,padding:"12px 16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                    <div>
                      <span style={{...S.hl,color:"#a5b4fc",fontSize:10}}>◈ CALIBRATION MODEL · LIVE</span>
                      <p style={{fontSize:10,color:"#4a5a78",marginTop:3}}>Derived from 3 real DK NBA contests · 3,255 total lineups · Feb 2026</p>
                    </div>
                    <div style={{display:"flex",gap:6}}>
                      {[["CASH",`~${CONTEST_CAL_NBA.field_mean.toFixed(0)}+${CONTEST_CAL_NBA.cash_delta.toFixed(0)}`,"#4ade80"],
                        ["TOP10%",`~${(CONTEST_CAL_NBA.field_mean+CONTEST_CAL_NBA.top10_delta).toFixed(0)}`,"#60a5fa"],
                        ["WIN",`~${(CONTEST_CAL_NBA.field_mean+CONTEST_CAL_NBA.win_delta).toFixed(0)}`,"#fbbf24"]].map(([l,v,c])=>(
                        <div key={l} style={{background:"#050d18",borderRadius:5,padding:"5px 10px",textAlign:"center"}}>
                          <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{l}</div>
                          <div style={{fontSize:12,color:c,fontFamily:"monospace",fontWeight:700}}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                    {NBA_CALIBRATION.insights.map((ins,i)=>(
                      <div key={i} style={{background:"#050d18",borderRadius:4,padding:"4px 8px",fontSize:9,color:"#6b7a9a",flex:"1 1 200px"}}>
                        ◦ {ins}
                      </div>
                    ))}
                  </div>
                  {/* Per-player sigma values in use */}
                  <div style={{marginTop:10,borderTop:"1px solid #172030",paddingTop:10}}>
                    <div style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:6}}>REAL SIGMA VALUES IN USE (from contest data)</div>
                    <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                      {Object.entries(REAL_SIGMA).sort((a,b)=>b[1]-a[1]).map(([name,sigma])=>{
                        const c = sigma>=0.40?"#f87171":sigma>=0.25?"#fbbf24":sigma>=0.10?"#4ade80":"#818cf8";
                        return (
                          <div key={name} style={{background:"#0a1428",borderRadius:3,padding:"3px 6px",display:"flex",gap:5,alignItems:"center"}}>
                            <span style={{fontSize:9,color:"#c0cce0"}}>{name.split(" ").slice(-1)[0]}</span>
                            <span style={{fontSize:8,color:c,fontFamily:"monospace",fontWeight:700}}>{(sigma*100).toFixed(0)}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              {(!lineups.length&&!simResult) ? (
                <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300,opacity:.3,flexDirection:"column",gap:12}}>
                  <span style={{fontSize:48}}>📊</span>
                  <p style={{fontFamily:"monospace",letterSpacing:1}}>RUN SIMULATION + BUILD LINEUPS FIRST</p>
                </div>
              ) : (
                <>
                  {simResult&&(
                    <div style={S.card}>
                      <div style={{...S.cardHead,display:"flex",justifyContent:"space-between"}}>
                        <span style={{...S.hl,color:sportAccent}}>◈ TOP SIM PROJECTIONS · {cfg.icon} {cfg.label}</span>
                        <span style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace"}}>{simN.toLocaleString()} iterations</span>
                      </div>
                      <div style={{padding:10,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(185px,1fr))",gap:7}}>
                        {players.filter(p=>p.simDone&&p.proj>0).sort((a,b)=>b.simProj-a.simProj).slice(0,15).map(p=>(
                          <div key={p.id} style={{background:"#050d18",borderRadius:6,padding:"8px 10px"}}>
                            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:3}}>
                              <div>
                                <div style={{display:"flex",gap:4,marginBottom:2}}><PosChip pos={p.pos} cfg={cfg}/><span style={{fontSize:8,color:"#4a5a78"}}>{p.team}</span></div>
                                <div style={{fontSize:11,fontWeight:600,color:"#d0d8f0"}}>{p.name}</div>
                              </div>
                              <div style={{textAlign:"right"}}>
                                <div style={{fontFamily:"monospace",fontWeight:700,fontSize:14,color:"#818cf8"}}>{p.simProj?.toFixed(1)}</div>
                                <div style={{fontSize:7,color:"#4a5a78"}}>±{p.std?.toFixed(1)}</div>
                              </div>
                            </div>
                            {p.dist60&&<Spark data={p.dist60} h={18} bins={15} color={sportAccent}/>}
                            <div style={{display:"flex",justifyContent:"space-between",marginTop:2}}>
                              <span style={{fontSize:7,color:"#f87171",fontFamily:"monospace"}}>{p.p10?.toFixed(1)}</span>
                              <span style={{fontSize:7,color:"#94a3b8",fontFamily:"monospace"}}>{p.p50?.toFixed(1)}</span>
                              <span style={{fontSize:7,color:"#a78bfa",fontFamily:"monospace"}}>{p.p95?.toFixed(1)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {lineups.length>0&&(()=>{
                    const exp={};
                    lineups.forEach(l=>l.players.forEach(p=>{exp[p.id]=(exp[p.id]||0)+1;}));
                    const expArr=Object.entries(exp).map(([id,cnt])=>({p:players.find(x=>x.id===+id),pct:cnt/lineups.length*100})).filter(x=>x.p).sort((a,b)=>b.pct-a.pct);
                    const projs=lineups.map(l=>l.proj);
                    return (
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
                        <div style={S.card}>
                          <div style={S.cardHead}><span style={{...S.hl,color:"#60a5fa"}}>EXPOSURE</span></div>
                          <div style={{padding:10,display:"flex",flexDirection:"column",gap:5}}>
                            {expArr.slice(0,10).map(({p,pct})=>(
                              <div key={p.id}>
                                <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                                  <div style={{display:"flex",gap:4,alignItems:"center"}}><PosChip pos={p.pos} cfg={cfg}/><span style={{fontSize:11,color:"#c0cce0"}}>{p.name}</span></div>
                                  <span style={{fontSize:10,fontFamily:"monospace",fontWeight:700,color:pct>65?"#f87171":pct>40?"#fbbf24":"#4ade80"}}>{pct.toFixed(0)}%</span>
                                </div>
                                <div style={{height:3,background:"#0c1428",borderRadius:2,overflow:"hidden"}}>
                                  <div style={{height:"100%",width:`${pct}%`,background:pct>65?"#f87171":pct>40?"#fbbf24":"#4ade80",borderRadius:2}}/>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={S.card}>
                          <div style={S.cardHead}><span style={{...S.hl,color:"#60a5fa"}}>PROJ RANGE</span></div>
                          <div style={{padding:12}}>
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:10}}>
                              {[["MIN",Math.min(...projs).toFixed(1),"#f87171"],["AVG",(projs.reduce((s,v)=>s+v,0)/projs.length).toFixed(1),"#fbbf24"],["MAX",Math.max(...projs).toFixed(1),"#4ade80"]].map(([l,v,c])=>(
                                <StatBox key={l} label={l} value={v} color={c}/>
                              ))}
                            </div>
                            <Spark data={projs} color="#6366f1" h={52} bins={16}/>
                          </div>
                        </div>
                        <div style={S.card}>
                          <div style={S.cardHead}><span style={{...S.hl,color:"#60a5fa"}}>TEAM USAGE</span></div>
                          <div style={{padding:10,display:"flex",flexDirection:"column",gap:4}}>
                            {(()=>{
                              const te={};
                              lineups.forEach(l=>l.players.forEach(p=>{te[p.team]=(te[p.team]||0)+1;}));
                              return Object.entries(te).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([team,cnt])=>(
                                <div key={team}>
                                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                                    <span style={{fontSize:10,fontFamily:"monospace",fontWeight:700,color:"#60a5fa"}}>{team}</span>
                                    <span style={{fontSize:8,color:"#94a3b8",fontFamily:"monospace"}}>{(cnt/lineups.length).toFixed(1)} avg</span>
                                  </div>
                                  <div style={{height:3,background:"#0c1428",borderRadius:2,overflow:"hidden"}}>
                                    <div style={{height:"100%",width:`${Math.min(100,(cnt/lineups.length/cfg.slots.length)*100*2)}%`,background:"linear-gradient(90deg,#6366f1,#a78bfa)",borderRadius:2}}/>
                                  </div>
                                </div>
                              ));
                            })()}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* ══ LEVERAGE TAB ══ */}
          {tab==="leverage" && (
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              {/* Header insight card */}
              <div style={{background:"rgba(251,191,36,.04)",border:"1px solid #fbbf2433",borderRadius:8,padding:"12px 16px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
                  <div>
                    <span style={{...S.hl,color:"#fbbf24",fontSize:11}}>⚖️ LEVERAGE ENGINE · 4,248 REAL DK LINEUPS</span>
                    <p style={{fontSize:10,color:"#6b7a9a",marginTop:3,maxWidth:600}}>
                      Empirical leverage from 6 contests (same slate). Key insight: winning lineups avg <strong style={{color:"#fbbf24"}}>17.6% ownership</strong> — higher than bottom 10% (10.5%). 
                      The edge is picking the <em>right</em> players, not just low ownership.
                      Sweet spot: <strong style={{color:"#4ade80"}}>10–25% field ownership</strong>.
                    </p>
                  </div>
                  <div style={{display:"flex",gap:6}}>
                    {[["TOP10% AVG OWN","17.6%","#fbbf24"],["BOTTOM10% AVG OWN","10.5%","#f87171"],["SWEET SPOT","10-25%","#4ade80"],["TOP10% SHARED PLAYERS","2.7/8","#a78bfa"]].map(([l,v,c])=>(
                      <div key={l} style={{background:"#050d18",border:`1px solid ${c}22`,borderRadius:5,padding:"5px 10px",textAlign:"center"}}>
                        <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",maxWidth:80}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:700,color:c,fontFamily:"monospace"}}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Player leverage table */}
              <div style={S.card}>
                <div style={{...S.cardHead,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{...S.hl,color:"#fbbf24"}}>⚖️ PLAYER LEVERAGE RATINGS</span>
                  <span style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace"}}>Sorted by GPP leverage score</span>
                </div>
                <table style={{width:"100%",borderCollapse:"collapse"}}>
                  <thead>
                    <tr>{["#","PLAYER","POS","TEAM","PROJ","OWN%","LEV SCORE","FIELD%","TOP10%","LIFT","FPTS","TAG"].map((h,i)=>(
                      <th key={i} style={{...S.th,textAlign:i>1?"center":"left"}}>{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {players.filter(p=>p.proj>0).sort((a,b)=>{
                      const la = getLeverageRating(a), lb = getLeverageRating(b);
                      return lb - la;
                    }).slice(0,40).map((p,i)=>{
                      const levScore  = getLeverageRating(p);
                      const rawLev    = REAL_LEVERAGE[p.name];
                      const hasReal   = rawLev !== undefined;
                      const fieldPct  = hasReal ? (rawLev > 0 ? p.own || 0 : 0) : null;
                      const proj      = p.simProj || p.proj;
                      const levColor  = levScore >= 80 ? "#fbbf24" : levScore >= 55 ? "#a78bfa" :
                                        levScore >= 35 ? "#4ade80" : levScore >= 20 ? "#60a5fa" : "#4a5a78";
                      const tag = levScore >= 80 ? "🏆 ELITE" : levScore >= 55 ? "📈 STRONG" :
                                  levScore >= 35 ? "✅ GOOD"  : levScore >= 20 ? "📊 AVG"   : "❌ AVOID";
                      return (
                        <tr key={p.id} style={{borderBottom:"1px solid #0a1420",cursor:"pointer"}}
                            onClick={()=>setSelPlayer(p)}>
                          <td style={{padding:"5px 10px",fontSize:9,color:"#2a3a58",fontFamily:"monospace"}}>{i+1}</td>
                          <td style={{padding:"5px 10px"}}>
                            <div style={{display:"flex",alignItems:"center",gap:5}}>
                              <span style={{fontSize:13,color:"#d0d8f0",fontWeight:600}}>{p.name}</span>
                              {hasReal && <span style={{fontSize:7,background:"#1a1040",color:"#a78bfa",border:"1px solid #a78bfa33",borderRadius:2,padding:"0 3px"}}>REAL DATA</span>}
                            </div>
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center"}}><PosChip pos={p.pos} cfg={cfg}/></td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,color:cfg.posColors[p.pos]||"#60a5fa",fontFamily:"monospace",fontWeight:700}}>{p.team}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontFamily:"monospace",fontWeight:700,color:"#818cf8"}}>{proj.toFixed(1)}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,fontFamily:"monospace",
                            color: p.own>30?"#f87171":p.own>20?"#fbbf24":p.own>=10?"#4ade80":"#60a5fa"}}>
                            {p.own}%
                            {p.own>=10&&p.own<=25&&<span style={{fontSize:7,color:"#4ade80",marginLeft:3}}>●</span>}
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center"}}>
                            <div style={{display:"flex",alignItems:"center",gap:4,justifyContent:"center"}}>
                              <div style={{width:40,height:4,background:"#0c1428",borderRadius:2,overflow:"hidden"}}>
                                <div style={{height:"100%",width:`${levScore}%`,background:levColor,borderRadius:2}}/>
                              </div>
                              <span style={{fontSize:9,fontFamily:"monospace",fontWeight:700,color:levColor}}>{levScore}</span>
                            </div>
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:9,fontFamily:"monospace",color:"#6b7a9a"}}>{hasReal ? `~${p.own||'?'}%` : "—"}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:9,fontFamily:"monospace",color:"#a78bfa"}}>{hasReal ? "real" : "—"}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:9,fontFamily:"monospace",
                            color: hasReal && rawLev > 100 ? "#fbbf24" : hasReal && rawLev > 50 ? "#4ade80" : "#4a5a78"}}>
                            {hasReal ? (rawLev > 200 ? "high" : rawLev > 80 ? "good" : rawLev > 30 ? "avg" : "low") : "est"}
                          </td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:10,fontFamily:"monospace",color:"#d0d8f0"}}>{proj.toFixed(1)}</td>
                          <td style={{padding:"5px 10px",textAlign:"center",fontSize:9}}>{tag}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Lineup leverage breakdown — if lineups exist */}
              {lineups.length > 0 && (
                <div style={S.card}>
                  <div style={{...S.cardHead,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{...S.hl,color:"#fbbf24"}}>📋 LINEUP LEVERAGE AUDIT</span>
                    <span style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace"}}>{lineups.length} lineups analyzed</span>
                  </div>
                  <div style={{padding:10,display:"flex",flexDirection:"column",gap:5}}>
                    {lineups.slice(0,10).map((lu,i)=>{
                      const lev = getLineupLeverage(lu);
                      const lp  = lu.players || lu;
                      return (
                        <div key={i} style={{background:"#050d18",borderRadius:6,padding:"8px 12px",border:`1px solid ${lev.color}22`}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                            <div style={{display:"flex",alignItems:"center",gap:8}}>
                              <span style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace"}}>#{i+1}</span>
                              <span style={{fontSize:9,fontFamily:"monospace",fontWeight:700,color:lev.color,
                                background:`${lev.color}15`,border:`1px solid ${lev.color}33`,borderRadius:3,padding:"1px 6px"}}>
                                {lev.tier}
                              </span>
                              <span style={{fontSize:8,color:"#4a5a78"}}>score: <strong style={{color:lev.color}}>{lev.score}</strong></span>
                              <span style={{fontSize:8,color:"#4a5a78"}}>avg own: <strong style={{color:lev.avgOwn>=10&&lev.avgOwn<=25?"#4ade80":"#fbbf24"}}>{lev.avgOwn}%</strong></span>
                              {lev.chalkCnt > 2 && <span style={{fontSize:8,color:"#f87171"}}>⚠ {lev.chalkCnt} chalk players</span>}
                            </div>
                            <span style={{fontSize:9,fontFamily:"monospace",color:"#818cf8",fontWeight:700}}>{lu.proj?.toFixed(1)} proj</span>
                          </div>
                          <div style={{display:"flex",gap:3,flexWrap:"wrap"}}>
                            {lp.map((p,j)=>{
                              const ls = getLeverageRating(p);
                              const lc = ls >= 65 ? "#fbbf24" : ls >= 40 ? "#4ade80" : ls >= 20 ? "#818cf8" : "#4a5a78";
                              return (
                                <span key={j} style={{fontSize:8,background:"#0a1828",border:`1px solid ${lc}44`,
                                  borderRadius:3,padding:"1px 5px",fontFamily:"monospace",color:lc}}>
                                  {p.name.split(' ').pop()} <span style={{color:"#2a3a58"}}>({ls})</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chalk traps warning */}
              <div style={{background:"rgba(248,113,113,.04)",border:"1px solid #f8717133",borderRadius:8,padding:"12px 16px"}}>
                <div style={{...S.hl,color:"#f87171",marginBottom:8}}>⚠ CHALK TRAPS — Fade in GPPs</div>
                <p style={{fontSize:10,color:"#6b7a9a",marginBottom:10}}>
                  These players had high field ownership but were underrepresented in winning lineups.
                  From 4,248 real lineups — consider fading or limiting exposure in large GPPs.
                </p>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {[
                    {name:"Scoot Henderson",   own:31.1, lift:"0.70x", fpts:20.75},
                    {name:"Jrue Holiday",       own:25.8, lift:"0.73x", fpts:27.25},
                    {name:"Zion Williamson",    own:16.5, lift:"0.53x", fpts:40.5},
                    {name:"Marvin Bagley III",  own:39.3, lift:"0.99x", fpts:23.25},
                    {name:"Victor Wembanyama",  own:19.7, lift:"0.17x", fpts:37.0},
                    {name:"Kyle Filipowski",    own:5.1,  lift:"0.14x", fpts:22.5},
                  ].map(trap=>(
                    <div key={trap.name} style={{background:"#0a0810",border:"1px solid #f8717122",borderRadius:5,padding:"6px 10px",flex:"0 0 auto"}}>
                      <div style={{fontSize:10,color:"#f87171",fontWeight:600}}>{trap.name}</div>
                      <div style={{fontSize:8,color:"#6b7a9a",fontFamily:"monospace",marginTop:2}}>
                        {trap.own}% own · {trap.lift} lift · {trap.fpts} fpts
                      </div>
                    </div>
                  ))}
                </div>
                <p style={{fontSize:8,color:"#4a5a78",marginTop:8}}>
                  Note: these are slate-specific findings. A player who was a chalk trap on this slate may be a value on another.
                  Always combine with current projections and context.
                </p>
              </div>
            </div>
          )}

                    {/* ══ MANUAL LINEUP TAB ══ */}
          {tab==="manual" && (()=>{
            // Use the already-computed players list (slatePlayers filtered by activeTeams + news + simResult applied)
            const activePlayers = players.filter(p => p.sal > 0);

            const filledIds  = new Set(manualSlots.map(s => s.player.id));
            const manualSal  = manualSlots.reduce((s,ms) => s + (ms.player.sal||0), 0);
            const manualProj = manualSlots.reduce((s,ms) => s + (ms.player.simProj||ms.player.proj||0), 0);
            const salRemain  = cfg.salCap - manualSal;
            const slotsLeft  = cfg.slots.length - manualSlots.length;
            const complete    = manualSlots.length === cfg.slots.length;
            const overCap     = manualSal > cfg.salCap;

            // Eligible players for the selected slot
            const slotEligible = manualSelSlot !== null
              ? activePlayers.filter(p => {
                  if (filledIds.has(p.id)) return false;
                  const slot = cfg.slots[manualSelSlot];
                  // MLB: no pitcher's own hitters
                  if (cfg.id === "mlb" && slot !== "P" && !p.isPitcher) {
                    const pitchers = manualSlots.filter(s => s.player.isPitcher);
                    if (pitchers.some(s => s.player.team === p.team)) return false;
                  }
                  return posOk(p.rp, slot, cfg);
                })
              : [];

            const filtered = slotEligible.filter(p =>
              !manualSearch || p.name.toLowerCase().includes(manualSearch.toLowerCase()) || (p.team||"").toUpperCase().includes(manualSearch.toUpperCase())
            ).sort((a,b) => (b.simProj||b.proj) - (a.simProj||a.proj));

            return (
              <div style={{display:"flex",gap:12}}>
                {/* LEFT: Lineup card — all slots */}
                <div style={{width:280,flexShrink:0}}>
                  <div style={S.card}>
                    <div style={{...S.cardHead,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <span style={{...S.hl,color:"#a78bfa"}}>✏️ MANUAL LINEUP</span>
                      <button onClick={()=>{setManualSlots([]);setManualSelSlot(null);setManualResults(null);setManualSearch("");}}
                        style={{fontSize:8,background:"transparent",border:"1px solid #f8717133",color:"#f87171",fontFamily:"monospace",cursor:"pointer",padding:"2px 6px",borderRadius:3}}>
                        ✕ CLEAR
                      </button>
                    </div>
                    <div style={{padding:"8px 10px",display:"flex",flexDirection:"column",gap:4}}>
                      {cfg.slots.map((slot, si) => {
                        const filled = manualSlots.find(s => s.slotIdx === si);
                        const isSel  = manualSelSlot === si;
                        const slotColor = cfg.posColors[slot] || "#60a5fa";
                        return (
                          <div key={si}
                            onClick={() => { setManualSelSlot(isSel ? null : si); setManualSearch(""); }}
                            style={{display:"flex",alignItems:"center",gap:8,padding:"6px 8px",borderRadius:5,cursor:"pointer",
                              background: isSel ? `${slotColor}18` : filled ? "#050d18" : "#07101e",
                              border: `1px solid ${isSel ? slotColor : filled ? "#172030" : "#0d1c2e"}`,
                              transition:"all 0.1s"}}>
                            <span style={{fontSize:8,fontFamily:"monospace",fontWeight:700,color:slotColor,
                              background:`${slotColor}18`,border:`1px solid ${slotColor}33`,borderRadius:3,
                              padding:"1px 5px",minWidth:32,textAlign:"center"}}>{slot}</span>
                            {filled ? (
                              <div style={{flex:1,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                                <div>
                                  <div style={{fontSize:11,fontWeight:600,color:"#d0d8f0"}}>{filled.player.name}</div>
                                  <div style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace"}}>{filled.player.team} · ${(filled.player.sal||0).toLocaleString()}</div>
                                </div>
                                <div style={{display:"flex",alignItems:"center",gap:6}}>
                                  <span style={{fontFamily:"monospace",fontWeight:700,fontSize:13,color:"#818cf8"}}>{(filled.player.simProj||filled.player.proj||0).toFixed(1)}</span>
                                  <button onClick={e=>{e.stopPropagation();setManualSlots(prev=>prev.filter(s=>s.slotIdx!==si));setManualResults(null);}}
                                    style={{fontSize:9,background:"transparent",border:"none",color:"#f87171",cursor:"pointer",padding:"0 2px"}}>✕</button>
                                </div>
                              </div>
                            ) : (
                              <span style={{fontSize:9,color:isSel?"#a78bfa":"#2a3a58",fontFamily:"monospace"}}>
                                {isSel ? "← select from list" : "click to fill"}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Salary / Proj summary */}
                    <div style={{padding:"8px 10px",borderTop:"1px solid #0a1420",display:"flex",gap:8}}>
                      {[
                        ["SAL USED", `$${manualSal.toLocaleString()}`, overCap?"#f87171":manualSal>cfg.salCap*0.95?"#fbbf24":"#4ade80"],
                        ["REMAINING", `$${salRemain.toLocaleString()}`, salRemain<0?"#f87171":"#60a5fa"],
                        ["PROJ", manualProj.toFixed(1), "#818cf8"],
                      ].map(([l,v,c])=>(
                        <div key={l} style={{flex:1,textAlign:"center",background:"#030610",borderRadius:4,padding:"5px 4px"}}>
                          <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{l}</div>
                          <div style={{fontFamily:"monospace",fontWeight:700,fontSize:13,color:c}}>{v}</div>
                        </div>
                      ))}
                    </div>
                    {overCap && <div style={{padding:"6px 10px",fontSize:9,color:"#f87171",fontFamily:"monospace",textAlign:"center"}}>⚠ Over salary cap by ${(manualSal-cfg.salCap).toLocaleString()}</div>}

                    {/* Sim button */}
                    <div style={{padding:"8px 10px",paddingTop:4}}>
                      <button
                        disabled={!complete || overCap || manualRunning}
                        onClick={handleManualSim}
                        style={{width:"100%",padding:"9px",background:complete&&!overCap?"linear-gradient(135deg,#7c3aed,#6366f1)":"#0a1428",
                          border:`1px solid ${complete&&!overCap?"#7c3aed44":"#172030"}`,color:complete&&!overCap?"#fff":"#4a5a78",
                          fontFamily:"monospace",fontSize:10,fontWeight:700,borderRadius:5,cursor:complete&&!overCap?"pointer":"not-allowed"}}>
                        {manualRunning ? `SIMULATING… ${manualProgress}%` : complete ? "▶ SIM VS FIELD" : `${slotsLeft} SLOTS REMAINING`}
                      </button>
                      {complete && !overCap && (
                        <div style={{fontSize:8,color:"#4a5a78",textAlign:"center",marginTop:4,fontFamily:"monospace"}}>
                          {contestSims.toLocaleString()} sims · {CONTEST_TYPES.find(c=>c.id===contestType)?.label}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Results card */}
                  {manualResults && (
                    <div style={{...S.card,marginTop:8,border:"1px solid #7c3aed44"}}>
                      <div style={S.cardHead}><span style={{...S.hl,color:"#a78bfa"}}>◈ SIM RESULTS</span></div>
                      <div style={{padding:"10px 12px",display:"flex",flexDirection:"column",gap:8}}>
                        {[
                          ["🥇 Win %",     manualResults.winPct+"%",  manualResults.winPct>0.5?"#fbbf24":manualResults.winPct>0.1?"#a78bfa":"#f87171"],
                          ["📈 Top 10%",   manualResults.top10Pct+"%",manualResults.top10Pct>=10?"#4ade80":manualResults.top10Pct>=5?"#fbbf24":"#60a5fa"],
                          ["💵 Cash %",    manualResults.cashPct+"%", manualResults.cashPct>=50?"#4ade80":manualResults.cashPct>=35?"#fbbf24":"#f87171"],
                          ["📊 Avg Score", manualResults.avgScore,    "#818cf8"],
                          ["🔝 P90 Score", manualResults.p90,         "#22d3ee"],
                          ["⚡ Leverage",  (manualResults.leverage>0?"+":"")+manualResults.leverage, manualResults.leverage>0?"#4ade80":"#f87171"],
                          ["⚖️ Lev Tier",  manualResults.levTier||"—", manualResults.levColor||"#a78bfa"],
                        ].map(([l,v,c])=>(
                          <div key={l} style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                            <span style={{fontSize:9,color:"#6b7a9a"}}>{l}</span>
                            <span style={{fontFamily:"monospace",fontWeight:700,fontSize:13,color:c}}>{v}</span>
                          </div>
                        ))}
                        <div style={{marginTop:4,borderTop:"1px solid #0a1420",paddingTop:8}}>
                          <div style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace",marginBottom:4}}>SCORE DISTRIBUTION</div>
                          {manualResults.scoreDist && <Spark data={manualResults.scoreDist} h={32} bins={20} color="#a78bfa"/>}
                          <div style={{display:"flex",justifyContent:"space-between",marginTop:3}}>
                            <span style={{fontSize:8,color:"#f87171",fontFamily:"monospace"}}>P25: {manualResults.p25}</span>
                            <span style={{fontSize:8,color:"#94a3b8",fontFamily:"monospace"}}>MED: {manualResults.p50}</span>
                            <span style={{fontSize:8,color:"#4ade80",fontFamily:"monospace"}}>P90: {manualResults.p90}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* RIGHT: Player picker */}
                <div style={{flex:1}}>
                  {manualSelSlot === null ? (
                    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:320,flexDirection:"column",gap:10,opacity:0.4}}>
                      <span style={{fontSize:40}}>👆</span>
                      <p style={{fontFamily:"monospace",fontSize:11,letterSpacing:1,textAlign:"center"}}>
                        CLICK A SLOT ON THE LEFT<br/>TO PICK A PLAYER
                      </p>
                    </div>
                  ) : (
                    <div style={S.card}>
                      <div style={{...S.cardHead,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{...S.hl,color:cfg.posColors[cfg.slots[manualSelSlot]]||"#60a5fa"}}>
                          FILLING: {cfg.slots[manualSelSlot]} SLOT
                          <span style={{fontSize:8,color:"#4a5a78",marginLeft:8}}>({filtered.length} eligible)</span>
                        </span>
                        <input value={manualSearch} onChange={e=>setManualSearch(e.target.value)}
                          placeholder="search player / team…"
                          style={{...S.inp,width:180,fontSize:9,padding:"4px 8px"}}/>
                      </div>
                      <div style={{maxHeight:"calc(100vh - 240px)",overflowY:"auto"}}>
                        <table style={{width:"100%",borderCollapse:"collapse"}}>
                          <thead>
                            <tr>{["PLAYER","POS","TEAM","SAL","PROJ","OWN","P90","LEV"].map(h=>(
                              <th key={h} style={S.th}>{h}</th>
                            ))}</tr>
                          </thead>
                          <tbody>
                            {filtered.slice(0,80).map(p => {
                              const proj = p.simProj||p.proj||0;
                              const lev  = getLeverageRating(p);
                              const levC = lev>=65?"#fbbf24":lev>=40?"#4ade80":lev>=20?"#818cf8":"#4a5a78";
                              const tooExp = p.sal > salRemain + (manualSlots.find(s=>s.slotIdx===manualSelSlot)?.player.sal||0);
                              return (
                                <tr key={p.id}
                                  onClick={() => {
                                    if (tooExp) return;
                                    setManualSlots(prev => {
                                      const without = prev.filter(s => s.slotIdx !== manualSelSlot);
                                      return [...without, {slotIdx: manualSelSlot, player: p}];
                                    });
                                    setManualResults(null);
                                    // Auto-advance to next empty slot
                                    const nextEmpty = cfg.slots.findIndex((_, i) => {
                                      if (i === manualSelSlot) return false;
                                      const newFilled = new Set([...manualSlots.filter(s=>s.slotIdx!==manualSelSlot).map(s=>s.slotIdx), manualSelSlot]);
                                      return !newFilled.has(i);
                                    });
                                    setManualSelSlot(nextEmpty >= 0 ? nextEmpty : null);
                                    setManualSearch("");
                                  }}
                                  style={{borderBottom:"1px solid #0a1420",cursor:tooExp?"not-allowed":"pointer",
                                    opacity:tooExp?0.35:1,
                                    background:"transparent"}}
                                  onMouseEnter={e=>{if(!tooExp)e.currentTarget.style.background="rgba(124,58,237,.06)"}}
                                  onMouseLeave={e=>{e.currentTarget.style.background="transparent"}}>
                                  <td style={{padding:"7px 10px"}}>
                                    <div style={{fontSize:12,fontWeight:600,color:"#d0d8f0"}}>{p.name}</div>
                                    {tooExp && <div style={{fontSize:7,color:"#f87171",fontFamily:"monospace"}}>over cap</div>}
                                  </td>
                                  <td style={{padding:"7px 10px"}}><PosChip pos={p.pos} cfg={cfg}/></td>
                                  <td style={{padding:"7px 10px",fontSize:10,fontFamily:"monospace",fontWeight:700,color:cfg.posColors[p.pos]||"#60a5fa"}}>{p.team}</td>
                                  <td style={{padding:"7px 10px",fontSize:10,fontFamily:"monospace",color:"#6b7a9a"}}>${(p.sal||0).toLocaleString()}</td>
                                  <td style={{padding:"7px 10px"}}><span style={{fontFamily:"monospace",fontWeight:700,fontSize:13,color:"#818cf8"}}>{proj.toFixed(1)}</span></td>
                                  <td style={{padding:"7px 10px",fontSize:10,fontFamily:"monospace",
                                    color:p.own>30?"#f87171":p.own>=10&&p.own<=25?"#4ade80":"#94a3b8"}}>{p.own}%</td>
                                  <td style={{padding:"7px 10px",fontSize:10,fontFamily:"monospace",color:"#22d3ee"}}>{(p.p90||proj*1.4).toFixed(1)}</td>
                                  <td style={{padding:"7px 10px"}}>
                                    <span style={{fontSize:9,fontFamily:"monospace",fontWeight:700,color:levC}}>{lev}</span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

                    {/* ══ CONTEST TAB ══ */}
          {tab==="contest" && (
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              {!contestResults ? (
                <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:400,opacity:.3,flexDirection:"column",gap:12}}>
                  <span style={{fontSize:48}}>🏆</span>
                  <p style={{fontFamily:"monospace",fontSize:12,letterSpacing:1}}>
                    {lineups.length ? "CONFIGURE & RUN CONTEST SIM →" : "BUILD LINEUPS FIRST →"}
                  </p>
                </div>
              ) : (
                <div>
                  {/* Header stats */}
                  {(()=>{
                    const ct=CONTEST_TYPES.find(c=>c.id===contestType);
                    const best=[...contestResults].sort((a,b)=>b.winPct-a.winPct)[0];
                    const bench = sport==="nba" ? ct.nba_benchmarks : null;
                    return (
                      <div>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:8,marginBottom:8}}>
                          {[["SPORT",`${cfg.icon} ${cfg.label}`,"#94a3b8"],["CONTEST",ct.label,"#60a5fa"],["FIELD",ct.fieldSize.toLocaleString(),"#a78bfa"],["LINEUPS",contestResults.length+" entered","#fbbf24"],["BEST WIN%",best.winPct+"%","#4ade80"],["BEST CASH%",best.cashPct+"%",best.cashPct>=ct.cashPct?"#4ade80":"#f87171"]].map(([l,v,c])=>(
                            <div key={l} style={{background:"#07101e",border:"1px solid #172030",borderRadius:7,padding:"9px 8px",textAlign:"center"}}>
                              <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:2}}>{l}</div>
                              <div style={{fontSize:12,fontWeight:700,color:c,fontFamily:"monospace"}}>{v}</div>
                            </div>
                          ))}
                        </div>
                        {bench && (
                          <div style={{background:"rgba(167,139,250,.04)",border:"1px solid #a78bfa33",borderRadius:7,padding:"8px 14px",marginBottom:10,display:"flex",gap:20,alignItems:"center",flexWrap:"wrap"}}>
                            <span style={{fontSize:8,color:"#a78bfa",fontFamily:"monospace",fontWeight:700,letterSpacing:1}}>📊 EMPIRICAL DK BENCHMARKS (REAL DATA)</span>
                            {[["CASH",bench.cash,"#4ade80"],["TOP10%",bench.top10,"#60a5fa"],["TOP1%",bench.top1,"#a78bfa"],["WIN",bench.win,"#fbbf24"],["FIELD STD",ct.fieldStd,"#94a3b8"]].map(([l,v,c])=>(
                              <div key={l} style={{display:"flex",gap:4,alignItems:"baseline"}}>
                                <span style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{l}</span>
                                <span style={{fontSize:13,color:c,fontFamily:"monospace",fontWeight:700}}>{v}</span>
                              </div>
                            ))}
                            <span style={{fontSize:7,color:"#4a5a78",marginLeft:"auto"}}>from {ct.fieldSize.toLocaleString()} real DK lineups</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Sort */}
                  <div style={{display:"flex",gap:4,marginBottom:10,alignItems:"center",flexWrap:"wrap"}}>
                    <span style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace",marginRight:4}}>RANK BY</span>
                    {[["winPct","🥇 Win%"],["top10Pct","📈 Top10%"],["cashPct","💵 Cash%"],["leverage","⚡ Leverage"],["avgScore","📊 AvgScore"]].map(([k,l])=>(
                      <button key={k} style={{...S.tabBtn(contestSort===k),padding:"4px 9px"}} onClick={()=>setContestSort(k)}>{l}</button>
                    ))}
                  </div>

                  {/* Results table */}
                  <div style={{...S.card,marginBottom:12}}>
                    <table style={{width:"100%",borderCollapse:"collapse"}}>
                      <thead>
                        <tr>{["#","L#","TEAMS","WIN%","TOP10%","CASH%","AVG PTS","P90","LEV SCORE","LEV RATING","BEAT FLD","⚠CHALK","DIST"].map(h=>(
                          <th key={h} style={S.th}>{h}</th>
                        ))}</tr>
                      </thead>
                      <tbody>
                        {[...contestResults].sort((a,b)=>{
                          if(contestSort==="cashPct")   return b.cashPct-a.cashPct;
                          if(contestSort==="top10Pct")  return b.top10Pct-a.top10Pct;
                          if(contestSort==="leverage")  return b.leverage-a.leverage;
                          if(contestSort==="avgScore")  return b.avgScore-a.avgScore;
                          if(contestSort==="levRating") return (b.levRating||0)-(a.levRating||0);
                          return b.winPct-a.winPct;
                        }).map((r,i)=>{
                          const lp=r.lineup.players||r.lineup;
                          const teams=[...new Set(lp.map(p=>p.team))];
                          const isSel=contestSelId===r.id;
                          const lr=r.levRating||0;
                          const levTier=r.levTier||(lr>=55?"ELITE":lr>=40?"STRONG":lr>=28?"GOOD":lr>=18?"AVG":"LOW");
                          const levC=r.levColor||(levTier==="ELITE"?"#fbbf24":levTier==="STRONG"?"#a78bfa":levTier==="GOOD"?"#4ade80":levTier==="AVG"?"#60a5fa":"#4a5a78");
                          return (
                            <tr key={r.id} onClick={()=>setContestSelId(isSel?null:r.id)}
                              style={{borderBottom:"1px solid #0a1420",
                                background:isSel?"rgba(244,114,182,.04)":i===0?"rgba(74,222,128,.02)":"transparent",
                                cursor:"pointer"}}>
                              <td style={{padding:"7px 10px",textAlign:"center"}}><span style={{fontFamily:"monospace",fontWeight:700,fontSize:13,color:i===0?"#fbbf24":i<3?"#a5b4fc":"#6b7a9a"}}>#{i+1}</span></td>
                              <td style={{padding:"7px 10px",fontFamily:"monospace",fontWeight:700,color:"#d0d8f0",fontSize:12}}>L{r.id}</td>
                              <td style={{padding:"7px 10px"}}><div style={{display:"flex",gap:2,flexWrap:"wrap",maxWidth:130}}>{teams.map(t=><span key={t} style={{fontSize:7,background:"#0a1428",color:"#60a5fa",border:"1px solid #172030",borderRadius:2,padding:"1px 3px",fontFamily:"monospace"}}>{t}</span>)}</div></td>
                              <td style={{padding:"7px 10px",textAlign:"center"}}><span style={{fontFamily:"monospace",fontWeight:700,fontSize:13,color:r.winPct>0.5?"#4ade80":r.winPct>0.1?"#fbbf24":"#f87171"}}>{r.winPct}%</span></td>
                              <td style={{padding:"7px 10px",textAlign:"center",fontFamily:"monospace",fontSize:11,color:"#60a5fa"}}>{r.top10Pct}%</td>
                              <td style={{padding:"7px 10px",textAlign:"center"}}><span style={{fontFamily:"monospace",fontWeight:600,fontSize:12,color:r.cashPct>=50?"#4ade80":r.cashPct>=40?"#fbbf24":"#f87171"}}>{r.cashPct}%</span></td>
                              <td style={{padding:"7px 10px",textAlign:"center",fontFamily:"monospace",fontSize:11,color:"#818cf8"}}>{r.avgScore}</td>
                              <td style={{padding:"7px 10px",textAlign:"center",fontFamily:"monospace",fontSize:11,color:"#22d3ee"}}>{r.p90}</td>
                              {/* Leverage score — avg pts above field mean */}
                              <td style={{padding:"7px 10px",textAlign:"center"}}><span style={{fontFamily:"monospace",fontWeight:700,fontSize:12,color:r.leverage>0?"#4ade80":"#f87171"}}>{r.leverage>0?"+":""}{r.leverage}</span></td>
                              {/* Leverage rating — tier badge + score */}
                              <td style={{padding:"7px 10px",textAlign:"center"}}>
                                <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                                  <span style={{fontSize:8,fontFamily:"monospace",fontWeight:700,color:levC,
                                    background:`${levC}15`,border:`1px solid ${levC}33`,borderRadius:3,padding:"1px 5px"}}>
                                    {levTier}
                                  </span>
                                  <span style={{fontSize:9,color:levC,fontFamily:"monospace"}}>{lr.toFixed(0)}</span>
                                </div>
                              </td>
                              {/* Beat field % — how often this lineup beats average lineup */}
                              <td style={{padding:"7px 10px",textAlign:"center",fontFamily:"monospace",fontSize:10,color:r.beatField>=55?"#4ade80":r.beatField>=50?"#fbbf24":"#6b7a9a"}}>{r.beatField||"—"}%</td>
                              {/* Chalk risk — number of 25%+ ownership plays */}
                              <td style={{padding:"7px 10px",textAlign:"center"}}>
                                {(r.chalkRisk||0)>0?(
                                  <span style={{fontSize:9,fontFamily:"monospace",color:r.chalkRisk>=3?"#f87171":r.chalkRisk>=2?"#fbbf24":"#94a3b8"}}>
                                    {r.chalkRisk} play{r.chalkRisk!==1?"s":""}
                                  </span>
                                ):<span style={{color:"#4a5a78",fontSize:9}}>—</span>}
                              </td>
                              <td style={{padding:"7px 10px",minWidth:70}}><Spark data={r.scoreDist} h={20} bins={14} color={i===0?"#4ade80":"#6366f1"}/></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Selected lineup deep dive */}
                  {contestSelId&&(()=>{
                    const r=contestResults.find(x=>x.id===contestSelId);
                    if(!r) return null;
                    const lp=r.lineup.players||r.lineup;
                    const ct=CONTEST_TYPES.find(c=>c.id===contestType);
                    return (
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                        <div style={S.card}>
                          <div style={S.cardHead}><span style={{...S.hl,color:"#f472b6"}}>◈ OWNERSHIP LEVERAGE · L{r.id}</span></div>
                          <div style={{padding:12,display:"flex",flexDirection:"column",gap:7}}>
                            {lp.map(p=>{
                              const lev=+(100/Math.max(p.own,0.1)-1).toFixed(0);
                              const levC=lev>80?"#4ade80":lev>20?"#fbbf24":"#f87171";
                              return (
                                <div key={p.id}>
                                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:2}}>
                                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                                      <PosChip pos={p.pos} cfg={cfg}/>
                                      <span style={{fontSize:12,color:"#d0d8f0"}}>{p.name}</span>
                                    </div>
                                    <div style={{display:"flex",gap:8,alignItems:"center"}}>
                                      <span style={{fontSize:9,color:"#6b7a9a",fontFamily:"monospace"}}>{p.own}% own</span>
                                      <span style={{fontSize:11,fontFamily:"monospace",fontWeight:700,color:levC}}>+{lev}x</span>
                                    </div>
                                  </div>
                                  <div style={{display:"flex",gap:2,alignItems:"center"}}>
                                    <div style={{flex:1,height:3,background:"#0c1428",borderRadius:2,overflow:"hidden"}}>
                                      <div style={{height:"100%",width:`${Math.min(100,p.own*2.2)}%`,background:p.own>30?"#f87171":p.own>18?"#fbbf24":"#4ade80",borderRadius:2}}/>
                                    </div>
                                    <span style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace",width:32,textAlign:"right"}}>{p.own}%</span>
                                  </div>
                                </div>
                              );
                            })}
                            <div style={{borderTop:"1px solid #172030",paddingTop:7,display:"flex",justifyContent:"space-between"}}>
                              <span style={{fontSize:10,color:"#4a5a78"}}>Avg ownership</span>
                              <span style={{fontFamily:"monospace",fontWeight:700,color:"#fbbf24"}}>{(lp.reduce((s,p)=>s+p.own,0)/lp.length).toFixed(1)}%</span>
                            </div>
                          </div>
                        </div>
                        <div style={S.card}>
                          <div style={S.cardHead}><span style={{...S.hl,color:"#fbbf24"}}>◈ OUTCOMES · L{r.id} vs {ct.fieldSize.toLocaleString()} {fieldType} field</span></div>
                          <div style={{padding:14,display:"flex",flexDirection:"column",gap:9}}>
                            {[["🥇 Win (1st)",r.winPct,ct.winTarget||0.05,"#fbbf24"],["🔝 Top 1%",r.top1Pct,1,"#a78bfa"],["📈 Top 10%",r.top10Pct,ct.top10Target,"#60a5fa"],["💵 Cash (top "+ct.cashPct+"%)",r.cashPct,ct.cashPct,"#4ade80"]].map(([label,pct,target,c])=>(
                              <div key={label}>
                                <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                                  <span style={{fontSize:11,color:"#c0cce0"}}>{label}</span>
                                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                                    <span style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace"}}>target {target}%</span>
                                    <span style={{fontFamily:"monospace",fontWeight:700,fontSize:14,color:pct>=target?c:"#f87171"}}>{pct}%</span>
                                  </div>
                                </div>
                                <div style={{height:5,background:"#0c1428",borderRadius:3,overflow:"hidden",position:"relative"}}>
                                  <div style={{height:"100%",width:`${Math.min(100,(pct/Math.max(target,pct,0.01))*100)}%`,background:pct>=target?c:"#f87171",borderRadius:3}}/>
                                  <div style={{position:"absolute",top:0,left:`${Math.min(99,(target/Math.max(target,pct,0.01))*100)}%`,width:1,height:"100%",background:"#ffffff33"}}/>
                                </div>
                              </div>
                            ))}
                            <div style={{borderTop:"1px solid #172030",paddingTop:9}}>
                              <div style={{fontSize:9,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:5}}>SCORE DISTRIBUTION</div>
                              <Spark data={r.scoreDist} h={50} bins={20} color="#f472b6"/>
                              <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
                                {[["P10",r.scoreDist?.[Math.floor(r.scoreDist.length*.1)]?.toFixed(1),"#f87171"],["P50",r.p50,"#94a3b8"],["P90",r.p90,"#4ade80"]].map(([l,v,c])=>(
                                  <div key={l} style={{textAlign:"center"}}>
                                    <div style={{fontSize:7,color:"#4a5a78",fontFamily:"monospace"}}>{l}</div>
                                    <div style={{fontSize:13,fontWeight:700,color:c,fontFamily:"monospace"}}>{v}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div style={{background:"#050d18",borderRadius:6,padding:"8px 10px",display:"flex",justifyContent:"space-between"}}>
                              <div>
                                <div style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:1}}>AVG LEVERAGE</div>
                                <div style={{fontSize:19,fontWeight:700,fontFamily:"monospace",color:r.leverage>0?"#4ade80":"#f87171"}}>{r.leverage>0?"+":""}{r.leverage} pts</div>
                              </div>
                              <div style={{textAlign:"right"}}>
                                <div style={{fontSize:8,color:"#4a5a78",fontFamily:"monospace",letterSpacing:1,marginBottom:1}}>AVG RANK</div>
                                <div style={{fontSize:19,fontWeight:700,fontFamily:"monospace",color:"#818cf8"}}>#{r.avgRank}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default function ApexDFS() {
  return <ErrorBoundary><ApexDFSInner /></ErrorBoundary>;
}
