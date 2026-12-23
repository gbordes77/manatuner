# Les terrains de Magic sont-ils bien pris en compte ? · 23 décembre 2026

Audit de ManaTuner 2.10.1. Ce document se lit seul. La même chose en page web : [index.html](index.html). Une ligne par terrain : [terrains.csv](terrains.csv). Pour refaire la mesure : [scripts](scripts/README.md).

> **Corrigé le même jour en 2.11.0 et 2.11.1.** Voir les [résultats](RESULTATS.md). Le vrai total était de 379 terrains faux, et non 375 : l’outil de ce rapport a été corrigé depuis.

## 1. La réponse en trois phrases

1. Toutes les extensions sont reconnues : les 1 228 terrains imprimés, de 1993 à Star Trek en novembre 2026, sont trouvés par leur nom.
2. Mais tous ne sont pas compris : 690 sont justes, 114 approximatifs et annoncés, 49 approximatifs sans que le joueur le sache, et 375 sont faux.
3. C’est sérieux pour un vrai joueur : sur 60 listes de tournoi récentes, 57 % affichent au moins un sort décalé de 5 points ou plus. Le moteur de calcul, lui, est bon : ce sont les fiches des terrains qui le trompent.

Vérifié sur le site public :

- **Un faux conseil en Standard.** J’ai importé une liste du Challenge Standard du 22 décembre. Le site écrit « Blue needs the most help: 16 sources for a Karsten target of 18 ». Le deck en a 20 : les quatre Multiversal Passage sont oubliées.
- **Huit terrains qui n’en sont pas.** Avec 20 Island, 4 The One Ring et 4 Ojer Pakpatiq, le site annonce « 28 lands », un score de 96 % « Excellent » et Counterspell à 91 %. La vérité est 20 terrains et 82,4 %. Les deux cartes ont disparu de la liste des sorts.

## 2. La couverture par extension

Aucune extension ne manque : 180 extensions ont apporté des terrains nouveaux, et tous sont reconnus. Les trous sont dans la compréhension.

| Période     | Terrains nouveaux | Justes | Annoncés | Cachés | Faux |
| ----------- | ----------------- | ------ | -------- | ------ | ---- |
| 1993 à 1999 | 157               | 81     | 0        | 5      | 71   |
| 2000 à 2007 | 190               | 122    | 0        | 13     | 55   |
| 2008 à 2014 | 160               | 114    | 15       | 10     | 21   |
| 2015 à 2019 | 163               | 98     | 15       | 2      | 48   |
| 2020 à 2023 | 256               | 136    | 40       | 10     | 70   |
| 2024 à 2026 | 302               | 139    | 44       | 9      | 110  |

| Format    | Terrains légaux | Justes | Annoncés | Cachés | Faux |
| --------- | --------------- | ------ | -------- | ------ | ---- |
| Standard  | 324             | 182    | 30       | 12     | 100  |
| Pioneer   | 649             | 369    | 85       | 15     | 180  |
| Modern    | 935             | 541    | 109      | 38     | 247  |
| Pauper    | 330             | 224    | 0        | 6      | 100  |
| Commander | 1225            | 688    | 114      | 49     | 374  |

À part, non comptés ci-dessus : 25 numérique (8 faux), 9 humoristique (6 faux), 2 à venir (1 faux).

### Les trois dernières sorties

- **The Hobbit, 14 août 2026.** 8 terrains, 3 faux. Bien lu : Les cinq doubles engagés simples. Mal lu : Elven Passage et Hobbit Hole lus dégagés. The Lonely Mountain : « Equipment » pris pour un type de base. Ce que voit le joueur : Bushwhack au tour 1 : jusqu’à 97 % affiché. Sans Elfe à montrer, la vérité est 84 %.
- **Reality Fracture, 2 octobre 2026.** 15 terrains, 12 faux. Bien lu : Hall of Echoes, Hexhaven Dueling Arena et Roiling Canopy. Mal lu : Les dix doubles qui demandent un planeswalker, Room of Refuge et Theorist’s Sanctum. Ce que voit le joueur : Des terrains annoncés dégagés dès le tour 2 alors qu’aucun planeswalker n’est en jeu : environ 2 points de trop.
- **Star Trek, 13 novembre 2026.** 22 terrains, 6 faux. Bien lu : Les dix planètes à deux couleurs et les cinq terrains « deux autres terrains ou plus ». Mal lu : Les cinq « Anomaly » : la couleur vient d’un jeton créé pour quatre à six manas. Et Starfleet Academy. Ce que voit le joueur : Cinq couleurs offertes par un terrain incolore : jusqu’à 18,5 points de trop.

### Toutes les extensions

| Extension                                          | Sortie     | Terrains | Justes | Annoncés | Cachés | Faux |
| -------------------------------------------------- | ---------- | -------- | ------ | -------- | ------ | ---- |
| Limited Edition Alpha (lea)                        | 1993-08-05 | 14       | 14     |          |        |      |
| Limited Edition Beta (leb)                         | 1993-10-04 | 1        | 1      |          |        |      |
| Arabian Nights (arn)                               | 1993-12-17 | 8        | 4      |          |        | 4    |
| Antiquities (atq)                                  | 1994-03-04 | 6        | 2      |          |        | 4    |
| Legends (leg)                                      | 1994-06-01 | 11       | 5      |          |        | 6    |
| The Dark (drk)                                     | 1994-08-01 | 4        |        |          |        | 4    |
| Fallen Empires (fem)                               | 1994-11-01 | 11       | 1      |          |        | 10   |
| HarperPrism Book Promos (phpr)                     | 1994-11-01 | 1        |        |          |        | 1    |
| Ice Age (ice)                                      | 1995-06-03 | 18       | 15     |          |        | 3    |
| Homelands (hml)                                    | 1995-10-01 | 5        |        |          |        | 5    |
| Alliances (all)                                    | 1996-06-10 | 8        | 1      |          |        | 7    |
| Mirage (mir)                                       | 1996-10-08 | 7        |        |          | 5      | 2    |
| Visions (vis)                                      | 1997-02-03 | 8        | 3      |          |        | 5    |
| Weatherlight (wth)                                 | 1997-06-09 | 4        | 2      |          |        | 2    |
| Tempest (tmp)                                      | 1997-10-14 | 16       | 15     |          |        | 1    |
| Judge Gift Cards 1998 (jgp)                        | 1998-01-01 | 1        |        |          |        | 1    |
| Stronghold (sth)                                   | 1998-03-02 | 1        | 1      |          |        |      |
| Exodus (exo)                                       | 1998-06-15 | 1        |        |          |        | 1    |
| Urza's Saga (usg)                                  | 1998-10-12 | 11       | 9      |          |        | 2    |
| Urza's Legacy (ulg)                                | 1999-02-15 | 5        | 3      |          |        | 2    |
| Urza's Destiny (uds)                               | 1999-06-07 | 1        | 1      |          |        |      |
| Mercadian Masques (mmq)                            | 1999-10-04 | 15       | 4      |          |        | 11   |
| Nemesis (nem)                                      | 2000-02-14 | 3        | 3      |          |        |      |
| Prophecy (pcy)                                     | 2000-06-05 | 2        | 1      |          |        | 1    |
| Invasion (inv)                                     | 2000-10-02 | 12       | 7      |          |        | 5    |
| Planeshift (pls)                                   | 2001-02-05 | 8        | 2      |          |        | 6    |
| Apocalypse (apc)                                   | 2001-06-04 | 5        | 5      |          |        |      |
| Odyssey (ody)                                      | 2001-10-01 | 19       | 13     |          |        | 6    |
| Torment (tor)                                      | 2002-02-04 | 5        |        |          |        | 5    |
| Judgment (jud)                                     | 2002-05-27 | 3        | 2      |          |        | 1    |
| Onslaught (ons)                                    | 2002-10-07 | 19       | 13     |          | 5      | 1    |
| Scourge (scg)                                      | 2003-05-26 | 1        |        |          |        | 1    |
| Mirrodin (mrd)                                     | 2003-10-02 | 8        | 7      |          |        | 1    |
| Darksteel (dst)                                    | 2004-02-06 | 3        | 3      |          |        |      |
| Champions of Kamigawa (chk)                        | 2004-10-01 | 14       | 13     |          |        | 1    |
| Betrayers of Kamigawa (bok)                        | 2005-02-04 | 2        | 2      |          |        |      |
| Saviors of Kamigawa (sok)                          | 2005-06-03 | 4        | 4      |          |        |      |
| Salvat 2005 (psal)                                 | 2005-08-22 | 3        | 1      |          |        | 2    |
| Ravnica: City of Guilds (rav)                      | 2005-10-07 | 11       | 8      |          |        | 3    |
| Guildpact (gpt)                                    | 2006-02-03 | 8        | 5      |          |        | 3    |
| Dissension (dis)                                   | 2006-05-05 | 11       | 7      |          |        | 4    |
| Coldsnap (csp)                                     | 2006-07-21 | 8        | 7      |          |        | 1    |
| Time Spiral (tsp)                                  | 2006-10-06 | 12       | 6      |          | 1      | 5    |
| Planar Chaos (plc)                                 | 2007-02-02 | 1        |        |          | 1      |      |
| Future Sight (fut)                                 | 2007-05-04 | 12       | 8      |          | 1      | 3    |
| Lorwyn (lrw)                                       | 2007-10-12 | 16       | 5      |          | 5      | 6    |
| Morningtide (mor)                                  | 2008-02-01 | 4        | 1      |          | 2      | 1    |
| Shadowmoor (shm)                                   | 2008-05-02 | 9        | 5      |          |        | 4    |
| Eventide (eve)                                     | 2008-07-25 | 6        |        |          |        | 6    |
| Shards of Alara (ala)                              | 2008-10-03 | 10       | 10     |          |        |      |
| Conflux (con)                                      | 2009-02-06 | 5        | 2      |          | 1      | 2    |
| Magic 2010 (m10)                                   | 2009-07-17 | 6        | 1      | 5        |        |      |
| Zendikar (zen)                                     | 2009-10-02 | 20       | 15     |          | 5      |      |
| Worldwake (wwk)                                    | 2010-02-05 | 13       | 12     |          |        | 1    |
| Rise of the Eldrazi (roe)                          | 2010-04-23 | 2        |        |          |        | 2    |
| Magic 2011 (m11)                                   | 2010-07-16 | 1        | 1      |          |        |      |
| Scars of Mirrodin (som)                            | 2010-10-01 | 6        | 1      | 5        |        |      |
| Mirrodin Besieged (mbs)                            | 2011-02-04 | 2        | 2      |          |        |      |
| New Phyrexia (nph)                                 | 2011-05-13 | 1        | 1      |          |        |      |
| Commander 2011 (cmd)                               | 2011-06-17 | 2        | 2      |          |        |      |
| Magic 2012 (m12)                                   | 2011-07-15 | 1        | 1      |          |        |      |
| Innistrad (isd)                                    | 2011-09-30 | 10       | 5      | 5        |        |      |
| Dark Ascension (dka)                               | 2012-02-03 | 3        | 3      |          |        |      |
| Avacyn Restored (avr)                              | 2012-05-04 | 5        | 4      |          | 1      |      |
| Magic 2013 Promos (pm13)                           | 2012-07-12 | 1        | 1      |          |        |      |
| Magic 2013 (m13)                                   | 2012-07-13 | 1        | 1      |          |        |      |
| Return to Ravnica Promos (prtr)                    | 2012-10-05 | 1        | 1      |          |        |      |
| Return to Ravnica (rtr)                            | 2012-10-05 | 7        | 6      |          |        | 1    |
| Gatecrash (gtc)                                    | 2013-02-01 | 6        | 6      |          |        |      |
| Dragon's Maze Promos (pdgm)                        | 2013-04-27 | 1        | 1      |          |        |      |
| Magic 2014 (m14)                                   | 2013-07-19 | 1        | 1      |          |        |      |
| Theros (ths)                                       | 2013-09-27 | 7        | 5      |          |        | 2    |
| Commander 2013 (c13)                               | 2013-11-01 | 1        | 1      |          |        |      |
| Born of the Gods (bng)                             | 2014-02-07 | 3        | 3      |          |        |      |
| Journey into Nyx (jou)                             | 2014-05-02 | 3        | 3      |          |        |      |
| Conspiracy (cns)                                   | 2014-06-06 | 1        |        |          |        | 1    |
| Magic 2015 (m15)                                   | 2014-07-18 | 2        | 1      |          |        | 1    |
| Duel Decks: Speed vs. Cunning (ddn)                | 2014-09-05 | 2        | 2      |          |        |      |
| Khans of Tarkir (ktk)                              | 2014-09-26 | 14       | 14     |          |        |      |
| Commander 2014 (c14)                               | 2014-11-07 | 3        | 2      |          | 1      |      |
| Fate Reforged (frf)                                | 2015-01-23 | 1        |        |          |        | 1    |
| Dragons of Tarkir (dtk)                            | 2015-03-27 | 1        |        |          |        | 1    |
| Magic Origins (ori)                                | 2015-07-17 | 2        | 2      |          |        |      |
| Battle for Zendikar (bfz)                          | 2015-10-02 | 18       | 15     | 2        |        | 1    |
| Zendikar Expeditions (exp)                         | 2015-10-02 | 3        |        | 3        |        |      |
| Commander 2015 (c15)                               | 2015-11-13 | 1        | 1      |          |        |      |
| Friday Night Magic 2016 (f16)                      | 2016-01-01 | 1        |        |          |        | 1    |
| Oath of the Gatewatch (ogw)                        | 2016-01-22 | 14       | 12     |          |        | 2    |
| Shadows over Innistrad (soi)                       | 2016-04-08 | 13       | 8      |          |        | 5    |
| Eldritch Moon (emn)                                | 2016-07-22 | 3        | 3      |          |        |      |
| Conspiracy: Take the Crown (cn2)                   | 2016-08-26 | 1        | 1      |          |        |      |
| Kaladesh (kld)                                     | 2016-09-30 | 8        | 3      | 5        |        |      |
| Commander 2016 (c16)                               | 2016-11-11 | 1        | 1      |          |        |      |
| Aether Revolt (aer)                                | 2017-01-20 | 1        |        |          |        | 1    |
| Amonkhet (akh)                                     | 2017-04-28 | 10       | 8      |          |        | 2    |
| Hour of Devastation (hou)                          | 2017-07-14 | 16       | 14     |          |        | 2    |
| Commander 2017 (c17)                               | 2017-08-25 | 1        |        |          |        | 1    |
| Ixalan (xln)                                       | 2017-09-29 | 12       | 1      |          | 1      | 10   |
| Rivals of Ixalan (rix)                             | 2018-01-19 | 8        | 1      |          |        | 7    |
| Dominaria (dom)                                    | 2018-04-27 | 7        | 6      |          |        | 1    |
| Battlebond (bbd)                                   | 2018-06-08 | 5        | 5      |          |        |      |
| Core Set 2019 (m19)                                | 2018-07-13 | 1        | 1      |          |        |      |
| Commander 2018 (c18)                               | 2018-08-10 | 2        | 2      |          |        |      |
| Guilds of Ravnica (grn)                            | 2018-10-05 | 2        |        |          |        | 2    |
| Ravnica Allegiance (rna)                           | 2019-01-25 | 1        |        |          |        | 1    |
| War of the Spark (war)                             | 2019-05-03 | 5        | 4      |          |        | 1    |
| Modern Horizons (mh1)                              | 2019-06-14 | 9        | 7      |          | 1      | 1    |
| Core Set 2020 (m20)                                | 2019-07-12 | 3        | 2      |          |        | 1    |
| Commander 2019 (c19)                               | 2019-08-23 | 1        | 1      |          |        |      |
| Throne of Eldraine (eld)                           | 2019-10-04 | 12       |        | 5        |        | 7    |
| Theros Beyond Death (thb)                          | 2020-01-24 | 1        | 1      |          |        |      |
| Commander 2020 (c20)                               | 2020-04-17 | 1        | 1      |          |        |      |
| Ikoria: Lair of Behemoths (iko)                    | 2020-04-24 | 6        | 6      |          |        |      |
| Core Set 2021 (m21)                                | 2020-07-03 | 1        | 1      |          |        |      |
| Jumpstart (jmp)                                    | 2020-07-17 | 5        |        |          |        | 5    |
| Zendikar Rising (znr)                              | 2020-09-25 | 39       | 7      | 30       |        | 2    |
| Commander Legends (cmr)                            | 2020-11-20 | 7        | 6      |          |        | 1    |
| Kaldheim (khm)                                     | 2021-02-05 | 28       | 26     |          | 1      | 1    |
| Commander 2021 (c21)                               | 2021-04-23 | 2        | 1      |          |        | 1    |
| Strixhaven: School of Mages (stx)                  | 2021-04-23 | 14       | 7      |          |        | 7    |
| Modern Horizons 2 Promos (pmh2)                    | 2021-05-06 | 2        | 1      |          | 1      |      |
| Modern Horizons 2 (mh2)                            | 2021-06-18 | 11       | 10     |          |        | 1    |
| Forgotten Realms Commander (afc)                   | 2021-07-23 | 1        | 1      |          |        |      |
| Adventures in the Forgotten Realms (afr)           | 2021-07-23 | 8        | 2      |          |        | 6    |
| Innistrad: Midnight Hunt (mid)                     | 2021-09-24 | 6        | 1      | 5        |        |      |
| Secret Lair Drop (sld)                             | 2021-10-15 | 2        | 2      |          |        |      |
| Innistrad: Crimson Vow (vow)                       | 2021-11-19 | 6        |        | 5        |        | 1    |
| Kamigawa: Neon Dynasty (neo)                       | 2022-02-18 | 9        | 6      |          | 1      | 2    |
| Streets of New Capenna Promos (psnc)               | 2022-04-29 | 5        | 5      |          |        |      |
| Streets of New Capenna (snc)                       | 2022-04-29 | 10       | 5      |          |        | 5    |
| Commander Legends: Battle for Baldur's Gate (clb)  | 2022-06-10 | 9        | 1      |          | 5      | 3    |
| Double Masters 2022 (2x2)                          | 2022-07-08 | 1        | 1      |          |        |      |
| Dominaria United (dmu)                             | 2022-09-09 | 13       | 10     |          |        | 3    |
| Warhammer 40,000 Commander (40k)                   | 2022-10-07 | 1        | 1      |          |        |      |
| The Brothers' War Commander (brc)                  | 2022-11-18 | 1        | 1      |          |        |      |
| The Brothers' War (bro)                            | 2022-11-18 | 6        | 3      |          |        | 3    |
| Phyrexia: All Will Be One (one)                    | 2023-02-10 | 7        | 6      |          |        | 1    |
| Phyrexia: All Will Be One Promos (pone)            | 2023-02-10 | 2        |        |          |        | 2    |
| March of the Machine: The Aftermath (mat)          | 2023-05-12 | 1        | 1      |          |        |      |
| Tales of Middle-earth Commander (ltc)              | 2023-06-23 | 2        | 2      |          |        |      |
| The Lord of the Rings: Tales of Middle-earth (ltr) | 2023-06-23 | 6        | 1      |          |        | 5    |
| Tales of Middle-earth Promos (pltr)                | 2023-06-23 | 3        | 1      |          |        | 2    |
| Wilds of Eldraine (woe)                            | 2023-09-08 | 6        | 5      |          | 1      |      |
| Doctor Who (who)                                   | 2023-10-13 | 3        | 2      |          |        | 1    |
| The Lost Caverns of Ixalan (lci)                   | 2023-11-17 | 31       | 13     |          | 1      | 17   |
| Jurassic World Collection (rex)                    | 2023-11-17 | 1        |        |          |        | 1    |
| Murders at Karlov Manor (mkm)                      | 2024-02-09 | 14       | 10     |          |        | 4    |
| Ravnica: Clue Edition (clu)                        | 2024-02-23 | 10       | 10     |          |        |      |
| Fallout (pip)                                      | 2024-03-08 | 9        | 4      |          |        | 5    |
| The Big Score (big)                                | 2024-04-19 | 2        | 1      |          |        | 1    |
| Outlaws of Thunder Junction Commander (otc)        | 2024-04-19 | 1        |        |          |        | 1    |
| Outlaws of Thunder Junction (otj)                  | 2024-04-19 | 15       | 11     |          |        | 4    |
| Modern Horizons 3 Commander (m3c)                  | 2024-06-14 | 6        | 2      |          |        | 4    |
| Modern Horizons 3 (mh3)                            | 2024-06-14 | 38       | 2      | 24       | 1      | 11   |
| Assassin's Creed (acr)                             | 2024-07-05 | 2        |        |          |        | 2    |
| Bloomburrow (blb)                                  | 2024-08-02 | 8        | 1      |          |        | 7    |
| Duskmourn: House of Horror (dsk)                   | 2024-09-27 | 16       | 5      |          |        | 11   |
| Foundations (fdn)                                  | 2024-11-15 | 1        | 1      |          |        |      |
| Aetherdrift (dft)                                  | 2025-02-14 | 14       | 7      |          | 1      | 6    |
| Aetherdrift Commander (drc)                        | 2025-02-14 | 1        | 1      |          |        |      |
| Tarkir: Dragonstorm (tdm)                          | 2025-04-11 | 6        |        | 5        |        | 1    |
| Final Fantasy (fin)                                | 2025-06-13 | 24       | 14     |          | 1      | 9    |
| Edge of Eternities Commander (eoc)                 | 2025-08-01 | 5        | 3      | 2        |        |      |
| Edge of Eternities (eoe)                           | 2025-08-01 | 7        | 6      |          |        | 1    |
| Avatar: The Last Airbender (tla)                   | 2025-11-21 | 19       | 11     | 5        |        | 3    |
| Final Fantasy Commander (fic)                      | 2025-12-05 | 1        |        |          |        | 1    |
| Lorwyn Eclipsed Commander (ecc)                    | 2026-01-23 | 3        | 1      | 1        |        | 1    |
| Lorwyn Eclipsed (ecl)                              | 2026-01-23 | 1        |        |          |        | 1    |
| Teenage Mutant Ninja Turtles Eternal (tmc)         | 2026-03-06 | 2        | 1      |          |        | 1    |
| Teenage Mutant Ninja Turtles (tmt)                 | 2026-03-06 | 7        | 6      |          |        | 1    |
| Secrets of Strixhaven Commander (soc)              | 2026-04-24 | 9        | 2      | 2        |        | 5    |
| Secrets of Strixhaven (sos)                        | 2026-04-24 | 8        | 6      |          | 1      | 1    |
| Marvel Super Heroes Commander (msc)                | 2026-06-26 | 2        | 2      |          |        |      |
| Marvel Super Heroes (msh)                          | 2026-06-26 | 20       | 10     |          | 5      | 5    |
| The Hobbit (hob)                                   | 2026-08-14 | 8        | 5      |          |        | 3    |
| The Hobbit Eternal (hoc)                           | 2026-08-14 | 1        | 1      |          |        |      |
| Reality Fracture (fra)                             | 2026-10-02 | 15       | 3      |          |        | 12   |
| Reality Fracture Commander (frc)                   | 2026-10-02 | 3        |        |          |        | 3    |
| Star Trek Commander (trc)                          | 2026-11-13 | 1        | 1      |          |        |      |
| Star Trek (trk)                                    | 2026-11-13 | 22       | 11     | 5        |        | 6    |

## 3. La couverture par type de terrain

| Mécanique                                      | Terrains | Justes | Annoncés | Cachés | Faux | Exemple                                                                                                     |
| ---------------------------------------------- | -------- | ------ | -------- | ------ | ---- | ----------------------------------------------------------------------------------------------------------- |
| Sort qui devient un terrain                    | 32       |        |          |        | 32   | [Growing Rites of Itlimoc](https://scryfall.com/search?q=!%22Growing%20Rites%20of%20Itlimoc%22)             |
| Cinq couleurs contre paiement                  | 28       | 1      |          |        | 27   | [Talon Gates of Madara](https://scryfall.com/search?q=!%22Talon%20Gates%20of%20Madara%22)                   |
| Demande un permanent en jeu                    | 23       |        |          |        | 23   | [Minas Tirith](https://scryfall.com/search?q=!%22Minas%20Tirith%22)                                         |
| Cinq couleurs, certains sorts seulement        | 20       |        |          |        | 20   | [Plaza of Heroes](https://scryfall.com/search?q=!%22Plaza%20of%20Heroes%22)                                 |
| Sans mana                                      | 19       |        |          |        | 19   | [Maze of Ith](https://scryfall.com/search?q=!%22Maze%20of%20Ith%22)                                         |
| À réserve de compteurs                         | 18       | 1      |          |        | 17   | [Crucible of the Spirit Dragon](https://scryfall.com/search?q=!%22Crucible%20of%20the%20Spirit%20Dragon%22) |
| Cinq couleurs sous condition                   | 17       | 1      |          |        | 16   | [Exotic Orchard](https://scryfall.com/search?q=!%22Exotic%20Orchard%22)                                     |
| Couleur choisie à l’entrée                     | 21       |        |          | 7      | 14   | [Thriving Isle](https://scryfall.com/search?q=!%22Thriving%20Isle%22)                                       |
| Terrain de rebond                              | 12       |        |          |        | 12   | [Simic Growth Chamber](https://scryfall.com/search?q=!%22Simic%20Growth%20Chamber%22)                       |
| Couleur contre sacrifice                       | 17       | 6      |          |        | 11   | [Crystal Vein](https://scryfall.com/search?q=!%22Crystal%20Vein%22)                                         |
| Terrain-créature                               | 49       | 39     |          |        | 10   | [Mutavault](https://scryfall.com/search?q=!%22Mutavault%22)                                                 |
| Cinq couleurs sans condition                   | 20       | 10     |          |        | 10   | [City of Brass](https://scryfall.com/search?q=!%22City%20of%20Brass%22)                                     |
| Quantité variable (Coffers, Cradle, Nykthos)   | 14       | 4      |          |        | 10   | [Nykthos, Shrine to Nyx](https://scryfall.com/search?q=!%22Nykthos%2C%20Shrine%20to%20Nyx%22)               |
| Seuil de vie (Duskmourn)                       | 10       |        |          |        | 10   | [Razortrap Gorge](https://scryfall.com/search?q=!%22Razortrap%20Gorge%22)                                   |
| Landscape (incolore, puis recherche)           | 10       |        |          |        | 10   | [Foreboding Landscape](https://scryfall.com/search?q=!%22Foreboding%20Landscape%22)                         |
| Terrain à filtre (hybride)                     | 10       |        |          |        | 10   | [Rugged Prairie](https://scryfall.com/search?q=!%22Rugged%20Prairie%22)                                     |
| À révéler (type de base)                       | 10       |        |          |        | 10   | [Choked Estuary](https://scryfall.com/search?q=!%22Choked%20Estuary%22)                                     |
| Terrain à filtre (un mana)                     | 10       |        |          |        | 10   | [Darkwater Catacombs](https://scryfall.com/search?q=!%22Darkwater%20Catacombs%22)                           |
| Deux manas ou plus                             | 13       | 3      |          | 2      | 8    | [Ancient Tomb](https://scryfall.com/search?q=!%22Ancient%20Tomb%22)                                         |
| Turbulent (terrains adverses)                  | 8        |        |          |        | 8    | [Turbulent Springs](https://scryfall.com/search?q=!%22Turbulent%20Springs%22)                               |
| Karoo (rend un terrain de base)                | 7        |        |          |        | 7    | [Karoo](https://scryfall.com/search?q=!%22Karoo%22)                                                         |
| Incolore utilitaire                            | 177      | 171    |          |        | 6    | [Reliquary Tower](https://scryfall.com/search?q=!%22Reliquary%20Tower%22)                                   |
| Mana réservé (hors cinq couleurs)              | 7        |        | 1        |        | 6    | [Castle Garenbrig](https://scryfall.com/search?q=!%22Castle%20Garenbrig%22)                                 |
| Seconde couleur contre paiement                | 6        |        |          |        | 6    | [Crypt of the Eternals](https://scryfall.com/search?q=!%22Crypt%20of%20the%20Eternals%22)                   |
| Recherche lente (Evolving Wilds)               | 6        |        |          |        | 6    | [Evolving Wilds](https://scryfall.com/search?q=!%22Evolving%20Wilds%22)                                     |
| À compteurs d’épuisement                       | 10       | 5      |          |        | 5    | [Sandstone Needle](https://scryfall.com/search?q=!%22Sandstone%20Needle%22)                                 |
| Cinq couleurs à compteurs                      | 8        | 3      |          |        | 5    | [Gemstone Mine](https://scryfall.com/search?q=!%22Gemstone%20Mine%22)                                       |
| Recherche à l’entrée (New Capenna)             | 5        |        |          |        | 5    | [Riveteers Overlook](https://scryfall.com/search?q=!%22Riveteers%20Overlook%22)                             |
| Repaire (rend un terrain)                      | 5        |        |          |        | 5    | [Crosis's Catacombs](https://scryfall.com/search?q=!%22Crosis's%20Catacombs%22)                             |
| Demande trois autres terrains du même type     | 5        |        |          |        | 5    | [Mystic Sanctuary](https://scryfall.com/search?q=!%22Mystic%20Sanctuary%22)                                 |
| Terrain avec aventure                          | 5        |        |          |        | 5    | [Midgar, City of Mako](https://scryfall.com/search?q=!%22Midgar%2C%20City%20of%20Mako%22)                   |
| Couleur sous condition de type (Tainted)       | 5        |        |          |        | 5    | [Tainted Wood](https://scryfall.com/search?q=!%22Tainted%20Wood%22)                                         |
| À révéler (type de créature)                   | 12       |        |          | 8      | 4    | [Temple of the Dragon Queen](https://scryfall.com/search?q=!%22Temple%20of%20the%20Dragon%20Queen%22)       |
| Tron et Cloudpost                              | 6        | 2      |          |        | 4    | [Urza's Tower](https://scryfall.com/search?q=!%22Urza's%20Tower%22)                                         |
| Une couleur, utilitaire                        | 36       | 33     |          |        | 3    | [Seat of the Synod](https://scryfall.com/search?q=!%22Seat%20of%20the%20Synod%22)                           |
| Cinq couleurs, créatures seulement             | 7        |        |          | 4      | 3    | [Cavern of Souls](https://scryfall.com/search?q=!%22Cavern%20of%20Souls%22)                                 |
| Change les autres terrains                     | 6        |        |          | 3      | 3    | [Urborg, Tomb of Yawgmoth](https://scryfall.com/search?q=!%22Urborg%2C%20Tomb%20of%20Yawgmoth%22)           |
| Double engagé simple                           | 91       | 90     |          |        | 1    | [Razortide Bridge](https://scryfall.com/search?q=!%22Razortide%20Bridge%22)                                 |
| Une couleur, entrée sous condition             | 24       |        | 23       |        | 1    | [Mistrise Village](https://scryfall.com/search?q=!%22Mistrise%20Village%22)                                 |
| Recherche payante (Panorama, Myriad)           | 16       | 15     |          |        | 1    | [Myriad Landscape](https://scryfall.com/search?q=!%22Myriad%20Landscape%22)                                 |
| Identité du commandant                         | 3        | 2      |          |        | 1    | [Command Tower](https://scryfall.com/search?q=!%22Command%20Tower%22)                                       |
| Type de base choisi à l’entrée                 | 1        |        |          |        | 1    | [Thran Portal](https://scryfall.com/search?q=!%22Thran%20Portal%22)                                         |
| Une couleur, engagé avec effet                 | 67       | 67     |          |        |      | [Bojuka Bog](https://scryfall.com/search?q=!%22Bojuka%20Bog%22)                                             |
| Deux faces : sort ou terrain                   | 50       |        | 50       |        |      | [Sink into Stupor](https://scryfall.com/search?q=!%22Sink%20into%20Stupor%22)                               |
| Engagé avec gain de vie                        | 40       | 40     |          |        |      | [Scoured Barrens](https://scryfall.com/search?q=!%22Scoured%20Barrens%22)                                   |
| Double typé engagé                             | 20       | 20     |          |        |      | [Haunted Mire](https://scryfall.com/search?q=!%22Haunted%20Mire%22)                                         |
| Terrain douloureux                             | 15       | 15     |          |        |      | [Shivan Reef](https://scryfall.com/search?q=!%22Shivan%20Reef%22)                                           |
| Une couleur, engagé à cycle                    | 15       | 15     |          |        |      | [Forgotten Cave](https://scryfall.com/search?q=!%22Forgotten%20Cave%22)                                     |
| Double dégagé avec contrepartie                | 12       | 11     |          | 1      |      | [Mount Doom](https://scryfall.com/search?q=!%22Mount%20Doom%22)                                             |
| Engagé trois couleurs                          | 10       | 10     |          |        |      | [Jungle Shrine](https://scryfall.com/search?q=!%22Jungle%20Shrine%22)                                       |
| Fetchland                                      | 10       |        |          | 10     |      | [Polluted Delta](https://scryfall.com/search?q=!%22Polluted%20Delta%22)                                     |
| Porte                                          | 10       | 10     |          |        |      | [Simic Guildgate](https://scryfall.com/search?q=!%22Simic%20Guildgate%22)                                   |
| Double d’origine                               | 10       | 10     |          |        |      | [Underground Sea](https://scryfall.com/search?q=!%22Underground%20Sea%22)                                   |
| Pathway                                        | 10       | 10     |          |        |      | [Clearwater Pathway](https://scryfall.com/search?q=!%22Clearwater%20Pathway%22)                             |
| Terrain rapide                                 | 10       |        | 10       |        |      | [Blackcleave Cliffs](https://scryfall.com/search?q=!%22Blackcleave%20Cliffs%22)                             |
| Verge                                          | 10       | 10     |          |        |      | [Blazemire Verge](https://scryfall.com/search?q=!%22Blazemire%20Verge%22)                                   |
| Terrain de choc                                | 10       | 10     |          |        |      | [Watery Grave](https://scryfall.com/search?q=!%22Watery%20Grave%22)                                         |
| Bond (multijoueur)                             | 10       | 10     |          |        |      | [Morphic Pool](https://scryfall.com/search?q=!%22Morphic%20Pool%22)                                         |
| Terrain de bataille                            | 10       |        | 10       |        |      | [Sunken Hollow](https://scryfall.com/search?q=!%22Sunken%20Hollow%22)                                       |
| Double typé engagé à cycle                     | 10       | 10     |          |        |      | [Sheltered Thicket](https://scryfall.com/search?q=!%22Sheltered%20Thicket%22)                               |
| Terrain à vérification                         | 10       |        | 10       |        |      | [Sulfur Falls](https://scryfall.com/search?q=!%22Sulfur%20Falls%22)                                         |
| Terrain de surveillance                        | 10       | 10     |          |        |      | [Undercity Sewers](https://scryfall.com/search?q=!%22Undercity%20Sewers%22)                                 |
| Terrain lent                                   | 10       |        | 10       |        |      | [Dreamroot Cascade](https://scryfall.com/search?q=!%22Dreamroot%20Cascade%22)                               |
| Triome                                         | 10       | 10     |          |        |      | [Ketria Triome](https://scryfall.com/search?q=!%22Ketria%20Triome%22)                                       |
| Temple (regard)                                | 10       | 10     |          |        |      | [Temple of Epiphany](https://scryfall.com/search?q=!%22Temple%20of%20Epiphany%22)                           |
| Terrain d’horizon                              | 6        | 6      |          |        |      | [Fiery Islet](https://scryfall.com/search?q=!%22Fiery%20Islet%22)                                           |
| Terrain de base                                | 6        | 6      |          |        |      | [Forest](https://scryfall.com/search?q=!%22Forest%22)                                                       |
| Base enneigée                                  | 6        | 6      |          |        |      | [Snow-Covered Forest](https://scryfall.com/search?q=!%22Snow-Covered%20Forest%22)                           |
| Fetchland lente (Mirage)                       | 5        |        |          | 5      |      | [Mountain Valley](https://scryfall.com/search?q=!%22Mountain%20Valley%22)                                   |
| Terrain à canaliser                            | 5        | 5      |          |        |      | [Boseiju, Who Endures](https://scryfall.com/search?q=!%22Boseiju%2C%20Who%20Endures%22)                     |
| Actif si frais ou avec une base (cycle inédit) | 5        |        |          | 5      |      | [Dark Fortress](https://scryfall.com/search?q=!%22Dark%20Fortress%22)                                       |
| Copie un autre terrain                         | 2        |        |          | 2      |      | [Vesuva](https://scryfall.com/search?q=!%22Vesuva%22)                                                       |
| Cinq couleurs à énergie                        | 1        | 1      |          |        |      | [Aether Hub](https://scryfall.com/search?q=!%22Aether%20Hub%22)                                             |
| Terrain qui se transforme en terrain           | 1        | 1      |          |        |      | [Havengul Laboratory](https://scryfall.com/search?q=!%22Havengul%20Laboratory%22)                           |
| Recherche rapide (Prismatic Vista)             | 1        |        |          | 1      |      | [Prismatic Vista](https://scryfall.com/search?q=!%22Prismatic%20Vista%22)                                   |
| Dépend du tour ou du premier joueur            | 1        |        |          | 1      |      | [Starting Town](https://scryfall.com/search?q=!%22Starting%20Town%22)                                       |
| Terrain-saga                                   | 1        | 1      |          |        |      | [Urza's Saga](https://scryfall.com/search?q=!%22Urza's%20Saga%22)                                           |

## 4. Les erreurs qui comptent

Classées par fréquence × écart. La fréquence vient de 489 listes MTGO et d’EDHREC. L’écart est celui du sort le plus touché, tours 1 à 5.

### 1. Les fetchlands ne voient que deux couleurs

- **Cartes :** [Polluted Delta](https://scryfall.com/search?q=!%22Polluted%20Delta%22), [Flooded Strand](https://scryfall.com/search?q=!%22Flooded%20Strand%22), [Scalding Tarn](https://scryfall.com/search?q=!%22Scalding%20Tarn%22)
- **Exemple :** Faithless Looting ({R}) au tour 1. Le site dit 74,1 %. La vérité est 86,1 %. Écart : −12,0 points, donc trop sévère.
- **Deck :** [Modern, 22 décembre, liste 27](https://www.mtgo.com/decklist/modern-challenge-32-2026-12-2212862673)
- **Qui est touché :** 65 % des decks Modern et 76 % des decks Legacy relevés en jouent. En Commander, Polluted Delta est dans 12 % des decks.
- **Cause :** Le site compte les deux types nommés. Il ignore que Polluted Delta peut chercher un Steam Vents. (`src/data/landSeed.ts:240`)
- **À savoir :** Le pire cas relevé vaut 64 points : Stubborn Denial, Modern du 23 décembre, liste 9.
- **Poids :** 2,99

### 2. Des couleurs comptées sans payer, ou pour le mauvais sort

- **Cartes :** [Planar Nexus](https://scryfall.com/search?q=!%22Planar%20Nexus%22), [Rockface Village](https://scryfall.com/search?q=!%22Rockface%20Village%22), [Great Hall of the Biblioplex](https://scryfall.com/search?q=!%22Great%20Hall%20of%20the%20Biblioplex%22), [Haven of the Spirit Dragon](https://scryfall.com/search?q=!%22Haven%20of%20the%20Spirit%20Dragon%22), [Heap Gate](https://scryfall.com/search?q=!%22Heap%20Gate%22)
- **Exemple :** Swords to Plowshares ({W}) au tour 1. Le site dit 47,5 %. La vérité est 11,7 %. Écart : +35,8 points, donc trop optimiste.
- **Deck :** [Legacy, 22 décembre, liste 9](https://www.mtgo.com/decklist/legacy-challenge-32-2026-12-2212862676)
- **Qui est touché :** 19 % des decks Standard, 17 % en Modern, et 5 % des decks Commander avec Three Tree City.
- **Cause :** Le site prend la liste des couleurs possibles donnée par Scryfall. Il ne lit ni « {1} », ni « seulement pour lancer une créature ». (`src/services/landService.ts:675`)
- **À savoir :** Cas plus courant : Burst Lightning avec 4 Rockface Village en Standard, 93,0 affiché pour 86,1.
- **Poids :** 0,89

### 3. Multiversal Passage ne donne aucune couleur

- **Cartes :** [Multiversal Passage](https://scryfall.com/search?q=!%22Multiversal%20Passage%22)
- **Exemple :** Requiting Hex ({B}) au tour 1. Le site dit 60,1 %. La vérité est 77,8 %. Écart : −17,7 points, donc trop sévère.
- **Deck :** [Standard, 22 décembre, liste 29](https://www.mtgo.com/decklist/standard-challenge-32-2026-12-2212862679)
- **Qui est touché :** 41 % des decks Standard et 11 % des decks Pioneer relevés. Le premier exemple proposé par le site la joue aussi.
- **Cause :** La carte dit « choisissez un type de terrain de base » et jamais « ajoutez du mana ». Scryfall n’indique donc aucune couleur, et le site non plus. (`src/services/landService.ts:675`)
- **Poids :** 0,82

### 4. Les terrains de rebond paient trop tôt

- **Cartes :** [Boros Garrison](https://scryfall.com/search?q=!%22Boros%20Garrison%22), [Simic Growth Chamber](https://scryfall.com/search?q=!%22Simic%20Growth%20Chamber%22), [Azorius Chancery](https://scryfall.com/search?q=!%22Azorius%20Chancery%22)
- **Exemple :** Kor Skyfisher ({1}{W}) au tour 2. Le site dit 83,5 %. La vérité est 68,6 %. Écart : +14,9 points, donc trop optimiste.
- **Deck :** [Pauper, 19 décembre, liste 24](https://www.mtgo.com/decklist/pauper-challenge-16-2026-12-1912862645)
- **Qui est touché :** 16 % des decks Pauper, 7 % en Modern. En Commander, chacun est dans 10 à 15 % des decks de ses deux couleurs.
- **Cause :** Le site compte deux manas avec ce seul terrain, même au tour 1. En jeu, il arrive engagé et renvoie un autre terrain en main. (`src/services/castability/jointPayment.ts:392`)
- **À savoir :** Preuve simple : avec 24 Azorius Chancery et rien d’autre, le site donne 96 % pour un sort blanc au tour 1. La vérité est 0.
- **Poids :** 0,65

### 5. Eldrazi Temple donne deux manas à tout le monde

- **Cartes :** [Eldrazi Temple](https://scryfall.com/search?q=!%22Eldrazi%20Temple%22)
- **Exemple :** un sort à quatre manas non Eldrazi ({2}{U}{B}) au tour 4. Le site dit 59,9 %. La vérité est 55,5 %. Écart : +4,4 points, donc trop optimiste.
- **Deck :** Deck de référence : 4 Eldrazi Temple, 10 Island, 10 Swamp
- **Qui est touché :** 18 % des decks Modern. Les sorts Eldrazi, eux, sont bien comptés.
- **Cause :** La fiche oublie que les deux manas ne servent qu’aux Eldrazi incolores. (`src/data/landSeed.ts:2118`)
- **Poids :** 0,32

### 6. Des sorts sont comptés comme des terrains

- **Cartes :** [The One Ring](https://scryfall.com/search?q=!%22The%20One%20Ring%22), [Ojer Axonil, Deepest Might](https://scryfall.com/search?q=!%22Ojer%20Axonil%2C%20Deepest%20Might%22), [Growing Rites of Itlimoc](https://scryfall.com/search?q=!%22Growing%20Rites%20of%20Itlimoc%22)
- **Exemple :** Karn, the Great Creator ({4}) au tour 4. Le site dit 82,0 %. La vérité est 69,3 %. Écart : +12,7 points, donc trop optimiste.
- **Deck :** [Legacy, 22 décembre, liste 9 (4 The One Ring)](https://www.mtgo.com/decklist/legacy-challenge-32-2026-12-2212862676)
- **Qui est touché :** 11 % des decks Legacy avec The One Ring, 6 % des decks Standard, surtout avec Ojer Axonil.
- **Cause :** The One Ring est écrit à la main dans la liste des terrains. Et toute carte dont le verso est un terrain est prise pour un terrain. (`src/data/landSeed.ts:1756`)
- **À savoir :** Le sort disparaît aussi de la liste. En Standard, 3 Ojer Axonil donnent 71,6 au lieu de 58,6 pour un sort à quatre manas.
- **Poids :** 0,30

### 7. Evolving Wilds et ses cousins sont comptés dégagés

- **Cartes :** [Evolving Wilds](https://scryfall.com/search?q=!%22Evolving%20Wilds%22), [Terramorphic Expanse](https://scryfall.com/search?q=!%22Terramorphic%20Expanse%22), [Fabled Passage](https://scryfall.com/search?q=!%22Fabled%20Passage%22), [Escape Tunnel](https://scryfall.com/search?q=!%22Escape%20Tunnel%22)
- **Exemple :** un sort bleu à un mana ({U}) au tour 1. Le site dit 86,1 %. La vérité est 74,1 %. Écart : +12,0 points, donc trop optimiste.
- **Deck :** Deck de référence : 4 Evolving Wilds, 10 Island, 10 Swamp
- **Qui est touché :** Evolving Wilds est dans 19 % des decks Commander d’EDHREC. Fabled Passage est dans 10 % des decks Standard relevés.
- **Cause :** Le terrain cherché arrive engagé. La fiche dit « toujours dégagé », et les cinq couleurs même si le deck n’a pas la base. (`src/data/landSeed.ts:351`)
- **Poids :** 0,29

### 8. Les terrains à compteurs d’épuisement

- **Cartes :** [Sandstone Needle](https://scryfall.com/search?q=!%22Sandstone%20Needle%22), [Hickory Woodlot](https://scryfall.com/search?q=!%22Hickory%20Woodlot%22), [Peat Bog](https://scryfall.com/search?q=!%22Peat%20Bog%22)
- **Exemple :** Crossover Collaboration ({2}{R}) au tour 3. Le site dit 47,4 %. La vérité est 70,7 %. Écart : −23,3 points, donc trop sévère.
- **Deck :** [Pauper, 22 décembre, liste 17](https://www.mtgo.com/decklist/pauper-challenge-16-2026-12-2212862675)
- **Qui est touché :** 6 % des decks Pauper.
- **Cause :** Deux erreurs à la fois : ils arrivent engagés et donnent deux manas. Le site lit dégagé et un seul mana. (`src/services/landService.ts:546`)
- **Poids :** 0,29

### 9. Cinq fiches écrites à la main avec une mauvaise entrée ou sans couleur

- **Cartes :** [Arena of Glory](https://scryfall.com/search?q=!%22Arena%20of%20Glory%22), [Treetop Village](https://scryfall.com/search?q=!%22Treetop%20Village%22), [Ghitu Encampment](https://scryfall.com/search?q=!%22Ghitu%20Encampment%22), [Grand Coliseum](https://scryfall.com/search?q=!%22Grand%20Coliseum%22), [Thran Portal](https://scryfall.com/search?q=!%22Thran%20Portal%22)
- **Exemple :** Goblin Welder ({R}) au tour 1. Le site dit 80,9 %. La vérité est 70,0 %. Écart : +10,9 points, donc trop optimiste.
- **Deck :** [Legacy, 22 décembre, liste 4](https://www.mtgo.com/decklist/legacy-challenge-32-2026-12-2212862676)
- **Qui est touché :** 11 % des decks Modern avec Arena of Glory.
- **Cause :** La fiche est fausse, et le texte de la carte n’est jamais relu. (`src/data/landSeed.ts:2506`)
- **Poids :** 0,28

### 10. Tron n’est jamais assemblé

- **Cartes :** [Urza's Tower](https://scryfall.com/search?q=!%22Urza's%20Tower%22), [Urza's Mine](https://scryfall.com/search?q=!%22Urza's%20Mine%22), [Urza's Power Plant](https://scryfall.com/search?q=!%22Urza's%20Power%20Plant%22)
- **Exemple :** un sort à six manas ({6}) au tour 6. Le site dit 18,8 %. La vérité est 29,9 %. Écart : −11,1 points, donc trop sévère.
- **Deck :** Deck de référence : 12 terrains Urza, 9 Forest
- **Qui est touché :** 16 % des decks Modern, 8 % en Legacy.
- **Cause :** Chaque terrain Urza compte pour un mana, même avec les deux autres en jeu. (`src/services/landService.ts:408`)
- **À savoir :** Jusqu’au tour 4, l’écart reste sous 1,5 point.
- **Poids :** 0,23

### 11. Les Landscapes et les repaires de New Capenna n’ont pas de couleur

- **Cartes :** [Perilous Landscape](https://scryfall.com/search?q=!%22Perilous%20Landscape%22), [Contaminated Landscape](https://scryfall.com/search?q=!%22Contaminated%20Landscape%22), [Riveteers Overlook](https://scryfall.com/search?q=!%22Riveteers%20Overlook%22)
- **Exemple :** Counterspell ({U}{U}) au tour 2. Le site dit 51,1 %. La vérité est 61,6 %. Écart : −10,5 points, donc trop sévère.
- **Deck :** [Pauper, 19 décembre, liste 10](https://www.mtgo.com/decklist/pauper-challenge-16-2026-12-1912862645)
- **Qui est touché :** 17 % des decks Pauper.
- **Cause :** Le site reconnaît « a basic land card » mais pas « a basic Island, Mountain, or Plains card ». (`src/services/landService.ts:750`)
- **Poids :** 0,22

### 12. Exotic Orchard et Reflecting Pool ne donnent aucune couleur

- **Cartes :** [Exotic Orchard](https://scryfall.com/search?q=!%22Exotic%20Orchard%22), [Reflecting Pool](https://scryfall.com/search?q=!%22Reflecting%20Pool%22)
- **Exemple :** un sort à deux symboles bleus ({1}{U}{U}) au tour 3. Le site dit 47,1 %. La vérité est 49,9 %. Écart : −2,8 points, donc trop sévère.
- **Deck :** Commander de référence : 1 Exotic Orchard, 36 bases, 99 cartes
- **Qui est touché :** 37 % des decks Commander d’EDHREC jouent Exotic Orchard.
- **Cause :** La fiche dit « toutes les couleurs » dans une case et « aucune » dans l’autre. L’estimation lit la seconde. (`src/data/landSeed.ts:1703`)
- **À savoir :** Pour Exotic Orchard, je suppose qu’un adversaire joue la couleur. Je ne sais pas à quelle fréquence c’est vrai.
- **Poids :** 0,17

### 13. Des terrains sans mana comptent pour un mana

- **Cartes :** [Maze of Ith](https://scryfall.com/search?q=!%22Maze%20of%20Ith%22), [Dark Depths](https://scryfall.com/search?q=!%22Dark%20Depths%22), [The Tabernacle at Pendrell Vale](https://scryfall.com/search?q=!%22The%20Tabernacle%20at%20Pendrell%20Vale%22)
- **Exemple :** Sphere of Resistance ({2}) au tour 2. Le site dit 98,0 %. La vérité est 92,5 %. Écart : +5,5 points, donc trop optimiste.
- **Deck :** [Legacy, 22 décembre, liste 16](https://www.mtgo.com/decklist/legacy-challenge-32-2026-12-2212862676)
- **Qui est touché :** 13 % des decks Legacy.
- **Cause :** Tout terrain compte au moins pour un mana incolore, même s’il n’en produit pas. (`src/services/castability/jointPayment.ts:91`)
- **Poids :** 0,16

### 14. « Arrive engagé. En arrivant, choisissez une couleur » est lu dégagé

- **Cartes :** [Sunken Citadel](https://scryfall.com/search?q=!%22Sunken%20Citadel%22), [Thriving Isle](https://scryfall.com/search?q=!%22Thriving%20Isle%22), [Uncharted Haven](https://scryfall.com/search?q=!%22Uncharted%20Haven%22)
- **Exemple :** Fiery Impulse ({R}) au tour 1. Le site dit 77,8 %. La vérité est 60,1 %. Écart : +17,7 points, donc trop optimiste.
- **Deck :** [Pioneer, 20 décembre, liste 20](https://www.mtgo.com/decklist/pioneer-challenge-16-2026-12-2012862661)
- **Qui est touché :** 2 % des decks Pioneer et 3 % des decks Modern avec Sunken Citadel. Les Thriving se jouent surtout en Commander.
- **Cause :** Le site cherche « enters tapped. » en fin de ligne. Une phrase de plus sur la même ligne, et il ne voit rien. (`src/services/landService.ts:549`)
- **Poids :** 0,15

### 15. City of Traitors et Crystal Vein ne valent qu’un mana

- **Cartes :** [City of Traitors](https://scryfall.com/search?q=!%22City%20of%20Traitors%22), [Crystal Vein](https://scryfall.com/search?q=!%22Crystal%20Vein%22)
- **Exemple :** Boromir, Warden of the Tower ({2}{W}) au tour 3. Le site dit 59,9 %. La vérité est 65,3 %. Écart : −5,4 points, donc trop sévère.
- **Deck :** [Legacy, 20 décembre, liste 10](https://www.mtgo.com/decklist/legacy-challenge-16-2026-12-2012862654)
- **Qui est touché :** 16 % des decks Legacy.
- **Cause :** La lecture automatique ne remplit jamais la quantité de mana. (`src/services/landService.ts:408`)
- **Poids :** 0,11

### 16. « À moins de contrôler un planeswalker » est lu comme un type de base

- **Cartes :** [Dedicated Commons](https://scryfall.com/search?q=!%22Dedicated%20Commons%22), [The Lonely Mountain](https://scryfall.com/search?q=!%22The%20Lonely%20Mountain%22), [Mystic Sanctuary](https://scryfall.com/search?q=!%22Mystic%20Sanctuary%22), [Minas Tirith](https://scryfall.com/search?q=!%22Minas%20Tirith%22)
- **Exemple :** Chainsaw ({1}{R}) au tour 2. Le site dit 84,4 %. La vérité est 82,5 %. Écart : +1,9 points, donc trop optimiste.
- **Deck :** [Standard, 22 décembre, liste 24](https://www.mtgo.com/decklist/standard-challenge-32-2026-12-2212862679)
- **Qui est touché :** Les dix doubles de Reality Fracture, et des terrains comme The Lonely Mountain ou Mystic Sanctuary.
- **Cause :** Le site prend le premier mot après « you control a ». Il croit donc que « planeswalker » est une sorte de Forêt. (`src/services/landService.ts:92`)
- **Poids :** 0,09

### 17. Path of Ancestry ne donne aucune couleur

- **Cartes :** [Path of Ancestry](https://scryfall.com/search?q=!%22Path%20of%20Ancestry%22)
- **Exemple :** un sort à deux symboles bleus ({1}{U}{U}) au tour 3. Le site dit 47,1 %. La vérité est 49,6 %. Écart : −2,5 points, donc trop sévère.
- **Deck :** Commander de référence : 1 Path of Ancestry, 36 bases, 99 cartes
- **Qui est touché :** 22 % des decks Commander d’EDHREC.
- **Cause :** Même oubli que pour Exotic Orchard. Command Tower, elle, est juste. (`src/data/landSeed.ts:2783`)
- **Poids :** 0,09

### 18. Cinq terrains-créatures toujours comptés engagés

- **Cartes :** [Den of the Bugbear](https://scryfall.com/search?q=!%22Den%20of%20the%20Bugbear%22), [Hive of the Eye Tyrant](https://scryfall.com/search?q=!%22Hive%20of%20the%20Eye%20Tyrant%22), [Hall of Storm Giants](https://scryfall.com/search?q=!%22Hall%20of%20Storm%20Giants%22)
- **Exemple :** Monastery Swiftspear ({R}) au tour 1. Le site dit 88,2 %. La vérité est 94,2 %. Écart : −6,0 points, donc trop sévère.
- **Deck :** [Pioneer, 20 décembre, liste 13](https://www.mtgo.com/decklist/pioneer-challenge-16-2026-12-2012862661)
- **Qui est touché :** 16 % des decks Pioneer.
- **Cause :** La carte dit « si vous contrôlez deux autres terrains ou plus ». Le site ne connaît que la formule « à moins que ». (`src/services/landService.ts:549`)
- **Poids :** 0,09

### 19. Quantités inventées pour Cradle, Coffers et Nykthos

- **Cartes :** [Gaea's Cradle](https://scryfall.com/search?q=!%22Gaea's%20Cradle%22), [Cabal Coffers](https://scryfall.com/search?q=!%22Cabal%20Coffers%22), [Nykthos, Shrine to Nyx](https://scryfall.com/search?q=!%22Nykthos%2C%20Shrine%20to%20Nyx%22), [Serra's Sanctum](https://scryfall.com/search?q=!%22Serra's%20Sanctum%22), [Tolarian Academy](https://scryfall.com/search?q=!%22Tolarian%20Academy%22)
- **Exemple :** un sort à deux symboles verts ({1}{G}{G}) au tour 3. Le site dit 52,1 %. La vérité est 46,6 %. Écart : +5,5 points, donc trop optimiste.
- **Deck :** Commander de référence : 1 Gaea’s Cradle, 36 bases, sans créature
- **Qui est touché :** 8 % des decks Legacy, et Commander.
- **Cause :** La fiche pose 3 ou 4 manas fixes, dès le tour 1. C’est contraire à la règle « ne jamais inventer ». (`src/data/landSeed.ts:2043`)
- **À savoir :** C’est une borne haute : avec des créatures, Gaea’s Cradle donne bien du mana.
- **Poids :** 0,07

### 20. Temple of the False God donne deux manas trop tôt

- **Cartes :** [Temple of the False God](https://scryfall.com/search?q=!%22Temple%20of%20the%20False%20God%22)
- **Exemple :** un sort à quatre manas ({2}{U}{B}) au tour 4. Le site dit 52,0 %. La vérité est 49,1 %. Écart : +2,9 points, donc trop optimiste.
- **Deck :** Commander de référence : 1 exemplaire, 36 bases, 99 cartes
- **Qui est touché :** 8 % des decks Commander.
- **Cause :** Il ne donne rien avant le cinquième terrain. Le site ne vérifie que le tour où il est posé. (`src/data/landSeed.ts:2016`)
- **Poids :** 0,04

### 21. Les terrains à filtre paient seuls

- **Cartes :** [Mystic Gate](https://scryfall.com/search?q=!%22Mystic%20Gate%22), [Darkwater Catacombs](https://scryfall.com/search?q=!%22Darkwater%20Catacombs%22)
- **Exemple :** un sort blanc à un mana ({W}) au tour 1. Le site dit 78,7 %. La vérité est 76,6 %. Écart : +2,1 points, donc trop optimiste.
- **Deck :** Commander de référence : 1 Mystic Gate, 36 bases, 99 cartes
- **Qui est touché :** Environ 16 % des decks Commander qui ont ces deux couleurs.
- **Cause :** Il faut un autre mana pour les activer. À partir du tour 2, l’écart devient presque nul. (`src/services/castability/jointPayment.ts:73`)
- **Poids :** 0,02

### 22. Les terrains à révéler sont toujours comptés engagés

- **Cartes :** [Port Town](https://scryfall.com/search?q=!%22Port%20Town%22), [Choked Estuary](https://scryfall.com/search?q=!%22Choked%20Estuary%22), [Frostboil Snarl](https://scryfall.com/search?q=!%22Frostboil%20Snarl%22)
- **Exemple :** un sort blanc à un mana ({W}) au tour 1. Le site dit 74,1 %. La vérité est 83,5 %. Écart : −9,4 points, donc trop sévère.
- **Deck :** Deck de référence : 4 Port Town, 10 Plains, 10 Island
- **Qui est touché :** Environ 15 % des decks Commander qui ont ces deux couleurs.
- **Cause :** Le site voit « enters tapped. » et ne lit pas la phrase d’avant. (`src/services/landService.ts:549`)
- **Poids :** 0,01

### Tes pistes, une par une

| Piste                                                                 | Verdict                    | Détail                                                                                                             |
| --------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| La quantité de mana n’est jamais lue automatiquement                  | Confirmé                   | 29 terrains concernés, dont City of Traitors et Sandstone Needle.                                                  |
| La réserve « créatures seulement » n’est jamais lue automatiquement   | Confirmé                   | 31 terrains comptent une couleur réservée comme si elle payait tout.                                               |
| Une entrée non comprise est supposée dégagée, donc toujours optimiste | Confirmé à 86 %            | 322 terrains faux penchent vers l’optimisme, 52 vers la sévérité. Les terrains à révéler sont lus engagés, à tort. |
| « Révéler une carte » est toujours traité comme dégagé                | Écarté                     | Cette ligne de code existe, mais aucun terrain actuel ne l’atteint.                                                |
| Les Verge ne sont reconnus que par leur nom                           | Confirmé                   | Les dix Verge sont justes. Leurs cousins Tainted Isle ou Nimbus Maze ne le sont pas.                               |
| Exotic Orchard, Reflecting Pool et Command Tower sont toujours bons   | Écarté pour deux sur trois | Exotic Orchard et Reflecting Pool ne donnent aucune couleur. Command Tower est juste en Commander.                 |
| Les fetchlands ne comptent que les types nommés                       | Confirmé                   | C’est même l’erreur la plus lourde en Modern et en Legacy.                                                         |
| Le cache du navigateur peut garder une ancienne fiche                 | Confirmé dans le code      | Pendant 30 jours, sauf si l’on change le numéro de version du cache. Je ne l’ai pas rejoué dans un navigateur.     |

## 5. Ce qu’il faut mettre en place

Écart moyen entre le site et la vérité, en points :

| Decks                                                   | Aujourd’hui | Après le lot 1 | Après les lots 1 et 2 |
| ------------------------------------------------------- | ----------- | -------------- | --------------------- |
| 60 listes de tournoi                                    | 3,7         | 1,6            | 0,4                   |
| Standard                                                | 2,6         | 0,1            | 0,1                   |
| Pioneer                                                 | 1,8         | 0,3            | 0,3                   |
| Modern                                                  | 4,4         | 2,9            | 0,6                   |
| Pauper                                                  | 1,8         | 0,3            | 0,3                   |
| Legacy                                                  | 7,7         | 4,3            | 0,5                   |
| Nature's Rhythm, exemple du site                        | 5,0         | 0,2            | 0,2                   |
| Atraxa, Praetors' Voice, exemple du site                | 4,3         | 1,9            | 1,3                   |
| The Ur-Dragon, deck moyen EDHREC                        | 4,7         | 3,6            | 0,9                   |
| Edgar Markov, deck moyen EDHREC                         | 2,0         | 0,5            | 0,4                   |
| Commander Esper économique, deck construit pour ce test | 10,7        | 7,2            | 7,2                   |

### Lot 1 · Lire juste · À faire en premier

- **Le problème réglé :** Les fiches fausses : 49 écrites à la main, 326 lues automatiquement, plus The One Ring.
- **Ça vaut le coup ?** Oui. À lui seul, il ramène l’écart moyen de 3,7 à 1,6 point sur 60 listes de tournoi. En Standard, de 2,6 à 0,1.
- **Effort :** Moyen. Quatre fichiers : la liste des terrains, la lecture automatique, l’import et une ligne du calcul.
- **Risque :** Moyen. Beaucoup de pourcentages bougent, dans les deux sens. Les analyses déjà enregistrées gardent les anciennes fiches : il faut le dire au joueur.
- **Ce qui bougera pour les joueurs :** Exemple Standard vérifié en ligne : le score passe de 62 à 68, et les sources bleues de 16 à 20. Le faux conseil « le bleu manque de sources » disparaît.
- **C’est réussi si :** Le script de comparaison ne trouve plus aucun terrain faux parmi les 324 légaux en Standard, hors cas listés. Counterspell avec 20 Island reste à 82,42 % et 87,75 %.

### Lot 2 · Les fetchlands voient les terrains du deck · À faire

- **Le problème réglé :** Un fetchland ne compte que pour deux couleurs, même quand le deck contient les bons doubles.
- **Ça vaut le coup ?** Oui. En Modern, l’écart moyen passe de 2,9 à 0,6 point. En Legacy, de 4,3 à 0,5. L’exemple Atraxa du site en profite aussi.
- **Effort :** Petit. Une fonction qui reçoit déjà tous les terrains du deck.
- **Risque :** Faible à moyen. Les pourcentages montent, jamais l’inverse. Il faut décider si les sources Karsten suivent la même règle.
- **Ce qui bougera pour les joueurs :** Faithless Looting au tour 1 dans la liste Modern citée : 74 devient 86. Les scores des decks Modern, Legacy et Commander montent.
- **C’est réussi si :** Sur les listes à fetchlands de ce rapport, l’écart avec le calcul indépendant passe sous 2 points pour les sorts des tours 1 à 3.

### Lot 3 · Le site dit quand il doute · À faire

- **Le problème réglé :** Aujourd’hui, un cycle inédit est mal lu en silence.
- **Ça vaut le coup ?** Oui. Une dizaine de questions simples posées au texte repèrent 319 des 326 fiches automatiques fausses, avec 33 fausses alertes. Mesuré, pas supposé.
- **Effort :** Petit. Un script à lancer à chaque extension, et une ligne discrète sous les résultats.
- **Risque :** Faible. Rien ne change dans les calculs.
- **Ce qui bougera pour les joueurs :** Aucun pourcentage. Une phrase du type « Room of Refuge : règle non comprise, chiffre à prendre avec prudence ».
- **C’est réussi si :** Rejoué sur Star Trek, Reality Fracture et The Hobbit, le script signale les 21 terrains mal lus.

### Lot 4 · Terrains à filtre et Tainted · Plus tard, si Commander devient prioritaire

- **Le problème réglé :** Ces terrains ont besoin d’un autre terrain pour donner leurs couleurs.
- **Ça vaut le coup ?** Peu. Aucun effet mesurable sur les listes de tournoi. Sur un deck Commander économique, l’écart passe de 7,2 à 4,4 points.
- **Effort :** Moyen. Le mécanisme des Verge peut resservir.
- **Risque :** Moyen. On touche au cœur du calcul.
- **Ce qui bougera pour les joueurs :** Surtout les sorts des tours 1 et 2 en Commander.
- **C’est réussi si :** Le deck Commander économique de ce rapport descend sous 5 points d’écart moyen.

## 6. Ce que je conseille de ne pas faire

- **Réécrire le moteur.** Il est juste quand les fiches le sont. Sur les 15 listes sans fetchland ni terrain faux, le pire écart est de 0,6 point.
- **Décrire les 1 264 terrains à la main.** Les 258 fiches manuelles contiennent déjà 49 erreurs et un artefact. Chaque extension en ajouterait une vingtaine.
- **Chiffrer exactement Tron, Cradle, Coffers ou Nykthos.** Le résultat dépend du reste du jeu. Mieux vaut compter le mana sûr et l’écrire.
- **Deviner les terrains des adversaires ou leurs points de vie.** Aucune donnée ne le permet. Exotic Orchard peut suivre Command Tower, avec une note. Les terrains de Duskmourn comptent comme engagés.
- **Retirer de la bibliothèque les cibles des fetchlands.** Je n’ai pas mesuré cet effet. Il est attendu petit, et le calcul deviendrait bien plus lourd.
- **Bloquer un deck dès qu’un terrain est douteux.** Deux decks Standard sur trois n’auraient plus aucun chiffre. Une phrase suffit.

## 7. Ma recommandation

**Oui, lancer. Commencer par le lot 1, puis les lots 2 et 3. Laisser le lot 4 de côté.** Le lot 1 suffit à remettre Standard et Pioneer d’aplomb et retire de vrais faux conseils. Le lot 2 est petit et règle Modern et Legacy. Le lot 3 évite de refaire cet audit à chaque extension. Ensemble, ils ramènent l’écart moyen de 3,7 à 0,4 point sur les listes de tournoi.

La mission est prête : [PROMPT-TERRAINS-DEV.md](../../prompts/PROMPT-TERRAINS-DEV.md).

## 8. Méthode et limites

- **Inventaire.** Téléchargé une seule fois sur Scryfall le 23 décembre 2026 : 1 264 terrains. 1 228 sont imprimés et sortis. À part : 25 cartes numériques, 9 humoristiques, 2 annoncées (Shimmering Citadel et Temple of Khonshu). 55 autres terrains de test ou de fête, absents de la recherche normale de Scryfall, ne sont pas étudiés. Chaque nom a été essayé en entier, recto, verso, sans accent et au format Arena, avec 43 noms alternatifs comme Kitezh, Sunken City. Seules trois impressions au numéro inhabituel échouent au format Arena.
- **Référence séparée.** J’ai écrit un lecteur de cartes qui n’utilise aucune ligne du projet. Il s’arrête s’il ne comprend pas une phrase. Il en reste une, sans effet, sur Gemstone Mine. Ses couleurs concordent avec celles de Scryfall partout, sauf 14 cartes expliquées une à une.
- **Calcul séparé.** J’ai aussi écrit un calculateur qui joue les terrains tour par tour. Il retrouve 82,42 % et 87,75 % pour Counterspell avec 20 Island. Il donne le même résultat que le mode exact du site sur 36 cas, et des valeurs calculables de tête sur 15 autres.
- **Contrôle à la main.** 92 terrains tirés au hasard, relus carte sous les yeux. Premier tirage de 52 : 2 erreurs dans mon classement, corrigées partout. Second tirage de 40 : aucune erreur. Le taux d’erreur restant est donc probablement sous 7 %. J’ai relu en plus les terrains accusés hors des grands cycles, ce qui m’a fait retirer deux accusations (Vesuva et Echoing Deeps).
- **Listes réelles.** 489 listes publiées par MTGO, du 17 au 23 décembre 2026, dans 16 tournois. 60 tirées au hasard ont été recalculées en entier, à 1,4 point près. Pour Commander : EDHREC, consulté le même jour. MTGGoldfish refuse les accès automatiques, je ne l’ai pas utilisé.
- **Ce que veut dire « faux ».** Une phrase de la carte est ignorée ou mal lue, et au moins un sort courant s’en trouve décalé d’un point ou plus, avec 4 exemplaires parmi 24 terrains. Les fetchlands sont classés « caché » : le site simplifie sans le dire.

Ce que je n’ai pas pu contrôler :

- Même question que le site : premier joueur, sept cartes, sans mulligan, sans adversaire. Le jeu en second n’a pas été mesuré.
- Les terrains qui dépendent d’une créature, d’un planeswalker ou des points de vie sont jugés comme si la condition n’était pas remplie. En partie, elle l’est parfois.
- Je ne sais pas à quelle fréquence Exotic Orchard donne la bonne couleur en vraie partie.
- Mon calcul ne retire pas de la bibliothèque les terrains cherchés, et ignore que City of Traitors se sacrifie.
- Les gains annoncés pour les lots viennent d’un prototype hors du projet, qui lit les cartes comme ma référence. Le développement devra les retrouver.
- Le mode exact accepte 122 terrains et Tempo 151 : je n’y ai trouvé aucune erreur. Tempo a ses propres règles, justes même pour Treetop Village dont la fiche est fausse. Tous deux refusent les autres terrains, ce qui est honnête. Le mulligan lit les mêmes fiches que l’estimation, donc hérite de leurs erreurs.
- Le glossaire du site range trois terrains de surveillance (Elegant Parlor, Lush Portico, Raucous Theater) dans les terrains « sous condition ». Ils arrivent toujours engagés.
