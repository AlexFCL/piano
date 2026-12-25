// Configuration modifiable sans changer le moteur. Poids 0 = exclu des tirages facultatifs.
const catalog = {
  songs: [],
  tracks: [],
  modules: {
    map: ['Mapping du manche','Trouve la case et écoute la note juste.','M4 5h16M4 10h16M4 15h16M4 20h16M8 3v19M16 3v19M12 12h.2'],
    song: ['Répertoire','Tire un morceau à apprendre ou à réviser.','M9 17V5l11-2v12M9 9l11-2M9 17a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3'],
    track:['Improvisation','Choisis un backing track et une contrainte.','M3 11v2M7 6v12M11 3v18M15 8v8M19 5v14M23 11v2'],
    bank:['Bibliothèque d’exercices','Retrouve tes études et tes tablatures.','M4 4h6v16H4zM13 5l5-1 3 15-5 1z'],
    melody:['Notes sur le manche','Retrouve une séquence de deux à cinq notes.','M3 5h18M3 12h18M3 19h18M7 3v18M17 3v18M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
    ear:['Intervalles','Identifie un intervalle entre deux sons.','M4 10a8 8 0 1 1 14 5q-3 2-4 5a4 4 0 0 1-7-2M8 10a4 4 0 1 1 7 3l-3 3']
  },
  routine: [
    {id:'map',daily:true,weight:1,share:2},
    {id:'melody',weight:2,share:2},
    {id:'song',weight:5,share:4},
    {id:'track',weight:4,share:4},
    {id:'bank',weight:2,share:2},
    {id:'ear',weight:2,share:1}
  ],
  exercises:[],
  constraints:['Commence par les fondamentales. Ajoute les quintes au deuxième passage.','Limite ta ligne à trois hauteurs pendant une section.','Joue sur deux cordes voisines et déplace la main gauche.','Réponds à une phrase de deux mesures en changeant seulement sa fin.','Laisse un espace avant chaque changement d’accord.','Relie deux fondamentales par une note d’approche.','Garde les mêmes notes et varie uniquement la durée des sons.','Joue un passage aux doigts, puis le même au médiator.'],
  intervals:['Unisson','Seconde mineure','Seconde majeure','Tierce mineure','Tierce majeure','Quarte juste','Triton','Quinte juste','Sixte mineure','Sixte majeure','Septième mineure','Septième majeure','Octave']
};
