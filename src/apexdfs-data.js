/**
 * APEXDFS MASTER DATA FILE
 * ========================
 * This file is the permanent home for ALL historical data fed into ApexDFS.
 * It gets imported by App.jsx and is NEVER overwritten — only appended to.
 *
 * Every time you give AJ new data (contest CSVs, projection CSVs, etc.),
 * the new data gets added here and this file gets re-exported.
 *
 * HOW TO USE:
 *   In App.jsx: import { APEX_DATA } from './apexdfs-data.js'
 *
 * DATA SECTIONS:
 *   APEX_DATA.nba.contests        — real DK NBA contest records
 *   APEX_DATA.nba.playerSigma     — per-player variance from real data
 *   APEX_DATA.nba.leverage        — who wins vs who the field plays
 *   APEX_DATA.mlb.contests        — real DK MLB contest records
 *   APEX_DATA.mlb.playerSigma     — per-player variance
 *   APEX_DATA.mlb.projHistory     — projection vs actual DK score history
 *   APEX_DATA.mlb.ownership       — real DK ownership by player
 *   APEX_DATA.nfl.contests        — real DK NFL contest records
 *   APEX_DATA.nfl.playerSigma     — per-player variance
 *
 * LAST UPDATED: 2026-03-14
 * TOTAL ENTRIES: 2,976 (NBA only so far)
 */

export const APEX_DATA = {

  // ═══════════════════════════════════════════════════════════════════════
  // NBA DATA
  // Source: 6 DK contest standings CSVs, same slate, Feb/Mar 2026
  // Total entries analyzed: 2,976
  // ═══════════════════════════════════════════════════════════════════════
  nba: {

    // Real contest records — each entry is one DK contest
    contests: [
      {
        id: "188775227", n: 356, date: "2026-03", sport: "nba",
        mean: 253.4, std: 23.8, win: 330.25, cash22: 269.5, top10: 281.0, top1: 307.5,
        maxEntries: null, // unknown from data
        ownership: {
          "Nikola Jokic":28.1,"Darius Garland":5.6,"Jakob Poeltl":5.1,
          "Kawhi Leonard":4.5,"Karl-Anthony Towns":4.2,"Brandon Miller":3.1,
          "Killian Hayes":2.8,"Maxime Raynaud":2.8,"Landry Shamet":2.5,"RJ Barrett":1.7,
          "Daeqwon Plowden":1.7,"Tristan da Silva":1.4,"Nique Clifford":1.4,
        },
        fpts: {
          "Nikola Jokic":64.5,"Kawhi Leonard":65.2,"Darius Garland":36.2,
          "Karl-Anthony Towns":40.8,"Brandon Miller":34.8,"Killian Hayes":19.0,
          "Landry Shamet":19.2,"RJ Barrett":27.8,"Tristan da Silva":27.5,
        },
        // leverage: positive = appears more in top10% than bottom10%
        leverage: {
          "Kawhi Leonard":74,"Tristan da Silva":79,"Killian Hayes":40,
          "Nikola Jokic":39,"Landry Shamet":29,"Daeqwon Plowden":26,
          "Dejounte Murray":22,"Christian Braun":22,
          "Mikal Bridges":-40,"Aaron Gordon":-40,"Patrick Baldwin Jr.":-31,
        },
      },
      {
        id: "188775236", n: 91, date: "2026-03", sport: "nba",
        mean: 256.6, std: 17.7, win: 307.5, cash22: 269.5, top10: 275.0, top1: 307.5,
        ownership: {
          "Nikola Jokic":38.5,"Landry Shamet":8.8,"Kawhi Leonard":8.8,
          "Jalen Suggs":4.4,"Zion Williamson":4.4,"Killian Hayes":3.3,
          "Darius Garland":3.3,"Maxime Raynaud":3.3,"Kevin Durant":3.3,
          "Scottie Barnes":3.3,"Alperen Sengun":3.3,
        },
        fpts: {
          "Nikola Jokic":64.5,"Kawhi Leonard":65.2,"Landry Shamet":19.2,
          "Darius Garland":36.2,"Scottie Barnes":30.0,
        },
        leverage: {
          "Kawhi Leonard":78,"Tristan da Silva":56,"Cody Williams":33,
          "Daeqwon Plowden":22,"Killian Hayes":11,
          "Mikal Bridges":-67,"Patrick Baldwin Jr.":-44,"RJ Barrett":-33,
        },
      },
      {
        id: "188776308", n: 60, date: "2026-03", sport: "nba",
        mean: 251.2, std: 19.5, win: 279.5, cash22: 266.8, top10: 270.2, top1: 279.5,
        ownership: {
          "Nikola Jokic":30.0,"Jalen Suggs":13.3,"OG Anunoby":10.0,
          "Killian Hayes":8.3,"Karl-Anthony Towns":8.3,"Brice Sensabaugh":6.7,
          "Jeremiah Fears":6.7,"Kawhi Leonard":5.0,"Jalen Brunson":5.0,"Miles Bridges":5.0,
        },
        fpts: {
          "Nikola Jokic":64.5,"Kawhi Leonard":65.2,"Brice Sensabaugh":45.8,
          "Jalen Brunson":51.5,"Miles Bridges":38.5,
        },
        leverage: {
          "Jakob Poeltl":83,"Tristan da Silva":67,"Darius Garland":50,
          "RJ Barrett":50,"Kawhi Leonard":50,
          "Jalen Suggs":-67,"Patrick Baldwin Jr.":-67,"Mikal Bridges":-67,
        },
      },
      {
        id: "188773480", n: 474, date: "2026-03", sport: "nba",
        mean: 252.6, std: 22.5, win: 310.75, cash22: 269.0, top10: 280.5, top1: 306.5,
        ownership: {
          "Nikola Jokic":24.2,"Darius Garland":5.0,"Jakob Poeltl":4.8,
          "Karl-Anthony Towns":4.6,"Killian Hayes":4.0,"Maxime Raynaud":3.2,
          "Kawhi Leonard":3.0,"Landry Shamet":2.3,"Scottie Barnes":2.3,
          "Wendell Carter Jr.":2.1,"Bennedict Mathurin":1.9,
        },
        fpts: {
          "Nikola Jokic":64.5,"Kawhi Leonard":65.2,"Karl-Anthony Towns":40.8,
          "Darius Garland":36.2,"Scottie Barnes":30.0,"Wendell Carter Jr.":34.8,
        },
        leverage: {
          "Kawhi Leonard":64,"Tristan da Silva":64,"Landry Shamet":41,
          "Killian Hayes":40,"Nikola Jokic":30,"Daeqwon Plowden":23,"Nique Clifford":23,
          "Aaron Gordon":-32,"Kevin Durant":-30,"Mikal Bridges":-29,"OG Anunoby":-26,
        },
      },
      {
        id: "188746631", n: 98, date: "2026-03", sport: "nba",
        mean: 304.6, std: 42.4, win: 394.5, cash22: 338.8, top10: 347.5, top1: 394.5,
        ownership: {
          "Sandro Mamukelashvili":9.2,"Jaime Jaquez Jr.":7.1,"Bam Adebayo":5.1,
          "Jalen Johnson":5.1,"Adem Bona":5.1,"Myron Gardner":4.1,
          "Dru Smith":4.1,"Simone Fontecchio":4.1,"Victor Wembanyama":4.1,
          "Quentin Grimes":3.1,"Devin Booker":3.1,"Cedric Coward":3.1,
        },
        fpts: {
          "Bam Adebayo":107.8,"Jalen Johnson":54.2,"Victor Wembanyama":65.8,
          "Devin Booker":47.2,"Simone Fontecchio":30.0,"Quentin Grimes":32.8,
        },
        leverage: {
          "Bam Adebayo":100,"Dyson Daniels":89,"Simone Fontecchio":67,
          "Jalen Johnson":33,"Jaime Jaquez Jr.":22,
          "Giannis Antetokounmpo":-33,"Cooper Flagg":-33,
        },
      },
      {
        id: "188709411", n: 1897, date: "2026-03", sport: "nba",
        mean: 298.1, std: 44.4, win: 405.5, cash22: 334.0, top10: 347.5, top1: 372.0,
        ownership: {
          "Bam Adebayo":7.5,"Victor Wembanyama":6.4,"Sandro Mamukelashvili":5.4,
          "Jalen Johnson":3.2,"Kasparas Jakucionis":2.7,"Simone Fontecchio":2.5,
          "Dru Smith":2.5,"Myron Gardner":2.0,"Nic Claxton":2.0,"Jalen Duren":1.7,
          "Ousmane Dieng":1.6,"De'Aaron Fox":1.6,
        },
        fpts: {
          "Bam Adebayo":107.8,"Victor Wembanyama":65.8,"Jalen Johnson":54.2,
          "De'Aaron Fox":44.8,"Jalen Duren":42.0,"Ousmane Dieng":34.5,
        },
        leverage: {
          "Bam Adebayo":100,"Jalen Johnson":72,"Simone Fontecchio":61,
          "Dyson Daniels":60,"Kasparas Jakucionis":55,"Dru Smith":46,
          "Myron Gardner":29,"Ousmane Dieng":23,
          "Cooper Flagg":-35,"Julian Champagnie":-25,"Pelle Larsson":-21,
          "Jaylen Brown":-16,
        },
      },
    ],

    // Per-player sigma from real DK contest data
    // Higher sigma = more boom/bust. Lower = reliable floor player.
    playerSigma: {
      "Tyrese Maxey":0.009,"Immanuel Quickley":0.058,"VJ Edgecombe":0.019,
      "Bilal Coulibaly":0.049,"Josh Hart":0.096,"Brandin Podziemski":0.099,
      "Rob Dillingham":0.118,"Mikal Bridges":0.139,"Jose Alvarado":0.165,
      "Brandon Ingram":0.155,"Guerschon Yabusele":0.168,"Jaylon Tyson":0.171,
      "Kevin Porter Jr.":0.130,"Jarrett Allen":0.147,"Collin Sexton":0.137,
      "Josh Giddey":0.026,"Grant Williams":0.037,"Brandon Miller":0.060,
      "Jalen Brunson":0.155,"Isaac Okoro":0.186,"Kon Knueppel":0.201,
      "Ryan Rollins":0.073,"Kyshawn George":0.194,"Scottie Barnes":0.255,
      "Tre Jones":0.251,"Cason Wallace":0.237,"Gui Santos":0.266,
      "Patrick Williams":0.275,"Quentin Grimes":0.200,"Moses Moody":0.288,
      "Landry Shamet":0.429,"OG Anunoby":0.340,"LaMelo Ball":0.324,
      "Karl-Anthony Towns":0.303,"RJ Barrett":0.365,"Kelly Oubre Jr.":0.225,
      "Dennis Schroder":0.585,"Alondes Williams":0.401,"Matas Buzelis":0.428,
      "Bub Carrington":0.522,"Nick Richards":0.440,"Dominick Barlow":0.460,
      "Ryan Kalkbrenner":0.510,"Sharife Cooper":0.410,"Jaylin Williams":0.768,
      "Andre Drummond":0.475,
    },

    // Calibration by contest size bucket (from 6 real contests)
    calibration: {
      tiny:  { count:1, fieldMean:251, fieldStd:19.5, cashDelta:15.5, top10Delta:19,  winDelta:28,  ownConc:1.60 },
      small: { count:2, fieldMean:257, fieldStd:18.1, cashDelta:13,   top10Delta:18,  winDelta:51,  ownConc:1.45 },
      mid:   { count:2, fieldMean:253, fieldStd:23.2, cashDelta:16,   top10Delta:27,  winDelta:77,  ownConc:1.10 },
      large: { count:1, fieldMean:298, fieldStd:44.4, cashDelta:36,   top10Delta:49,  winDelta:107, ownConc:0.80 },
    },
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MLB DATA
  // Currently: Retrosheet historical calibration only (hardcoded in app)
  // Needed: DK contest standings CSVs, projection vs actual CSVs
  // ═══════════════════════════════════════════════════════════════════════
  mlb: {
    contests: [],       // add DK contest CSVs here
    playerSigma: {},    // will be populated from projection vs actual data
    projHistory: [],    // { date, player, proj, actual, salary, ownership }
    ownership: {},      // { playerName: avgOwnership% }
    calibration: {},    // will be derived once we have contest data
  },

  // ═══════════════════════════════════════════════════════════════════════
  // NFL DATA
  // Currently: no real data
  // Needed: DK contest standings CSVs, projection vs actual CSVs
  // ═══════════════════════════════════════════════════════════════════════
  nfl: {
    contests: [],
    playerSigma: {},
    projHistory: [],
    ownership: {},
    calibration: {},
  },

  // ═══════════════════════════════════════════════════════════════════════
  // META
  // ═══════════════════════════════════════════════════════════════════════
  meta: {
    lastUpdated: "2026-03-14",
    totalContests: 6,
    totalEntries: 2976,
    sports: ["nba"],
    version: 1,
    changelog: [
      "2026-03-14: Initial build. NBA only. 6 contests from same slate, 2,976 entries.",
    ],
  },
};
