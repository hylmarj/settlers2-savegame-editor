import type { Dictionary } from './Dictionary';

/** French controls, validation and help. DOS filenames stay literal on French systems. */
export const fr = {
  posts: {
    stores: 'Entrepôts',
    military: 'Bâtiments militaires',
    barracks: 'Baraquement',
    guardhouse: 'Salle des gardes',
    watchtower: 'Tour de garde',
    fortress: 'Forteresse',
    allPlayers: 'Tous les joueurs',
    allTypes: 'Tous les types',
    vacant: 'Places libres',
    empty: 'Sans pièces',
    blocked: 'Livraisons désactivées',
    edited: 'Modifiés',
    clear: 'Effacer les filtres',
    garrison: 'Garnison',
    present: 'Sur place',
    reserved: 'Places réservées',
    incoming: 'Renforts en route',
    deployed: 'En mission',
    defenders: 'Défenseurs',
    armor: 'Armures',
    delivery: 'Livraison de pièces',
    orders: 'Pièces commandées',
    on: 'Activée',
    off: 'Désactivée',
    unknown: 'Inconnu',
    partial:
      "Certains bâtiments militaires n'ont pas pu être vérifiés. Seuls les bâtiments vérifiés figurent sur la carte.",
    unverified:
      "Les bâtiments militaires de cette sauvegarde n'ont pas pu être chargés de façon fiable.",
    lockEmpty: "La garnison sera modifiable après l'arrivée du premier soldat.",
    lockPolicy: 'Impossible de vérifier le réglage des livraisons de pièces pour ce bâtiment.',
    lockOrders: 'Impossible de vérifier les commandes de pièces pour ce bâtiment.',
    lockDelivery:
      "Les livraisons de pièces ne peuvent pas être modifiées tant qu'une commande est en attente.",
    lockReserved: 'Vous ne pouvez pas modifier la garnison tant que des places sont réservées.',
    lockArmor: 'Les armures stockées ici empêchent de modifier la garnison.',
    none: 'Cette sauvegarde ne contient aucun bâtiment militaire.',
    noMatch: 'Aucun bâtiment ne correspond aux filtres.',
    outside: 'Le bâtiment sélectionné ne correspond plus aux filtres.',
    detail: 'Détails du bâtiment',
    restore: 'Rétablir le bâtiment',
    gold: 'Dans Gold, laissez au moins un soldat dans chaque bâtiment occupé. La désactivation des livraisons annule les commandes en attente. Les pièces déjà en route arriveront à destination.',
    cancelOrders:
      "La désactivation des livraisons annule les commandes en attente d'envoi ({count}).",
    restoreOrders:
      'Réactivez les livraisons dans ce brouillon pour rétablir les commandes annulées ({count}).',
    troopLimit:
      'Maximum sur place {limit} / {capacity}. Les autres places sont réservées dans la sauvegarde.',
    coinLimit:
      'Maximum sur place {limit} / {capacity}. Chaque pièce commandée doit avoir une place libre à son arrivée.',
    orderSpace:
      'Ramenez le stock de pièces à {limit} au maximum pour rétablir les commandes initiales.',
    rules:
      "Dans RttR, laissez au moins un soldat dans chaque bâtiment occupé. Seuls les soldats en bonne santé et sans mission sont modifiables. Une pièce en route occupe une place et bloque le bouton des livraisons jusqu'à son arrivée.",
    rankLimit:
      'Tous les grades autorisés ont atteint leur limite. Vérifiez les réglages militaires du jeu.',
    locked:
      "Certaines commandes sont bloquées en raison des livraisons, de l'état des soldats ou des événements en cours.",
    add: 'Ajouter un soldat',
    remove: 'Retirer un soldat',
    rank: 'Grade',
    soldier: 'Soldat',
    help: "La partie s'ouvre sur les entrepôts. Passez aux bâtiments militaires et filtrez la carte par joueur, type ou état. Les places réservées sont déjà déduites. Les deux cartes partagent le même historique. Toutes les modifications sont enregistrées dans un seul fichier.",
    reassign:
      "Selon les réglages militaires, le jeu peut renvoyer des soldats à l'entrepôt après le chargement.",
    alt: 'Une forteresse avec deux soldats et trois pièces dans RttR.',
  },
  locale: 'fr',
  languageName: 'Français',
  language: 'Langue',
  guide: 'Guide illustré',
  project: 'Code source',
  offline: "Télécharger l'éditeur hors ligne",
  report: 'Signaler un problème',
  pageTitle: 'Éditeur de sauvegardes The Settlers II | Gold Edition et RttR',
  description:
    'Modifiez les stocks, les garnisons et les pièces de The Settlers II Gold Edition et Return to the Roots. Ouvrez un fichier DAT ou SAV et enregistrez la copie hors ligne.',
  guideTitle:
    'Comment modifier une sauvegarde de The Settlers II Gold Edition ou de Return to the Roots ?',
  back: "Ouvrir l'éditeur",
  screenshot: 'Carte, quartier général sélectionné, stocks et liste des modifications',
  downloadTip:
    'Téléchargez le fichier HTML dans la rubrique Assets et ouvrez-le dans votre navigateur, même sans connexion à Internet.',
  source: 'Fichier source',
  ambiguousFiles:
    "Certains fichiers ont le même nom, la même taille et la même date de modification. Ouvrez séparément l'exemplaire voulu.",
  batchAdded: 'Ajout total de {delta}.',
  batchUnchanged: 'Quantités inchangées.',
  firstInvalid: 'Aller à la première quantité incorrecte',
  skipToStock: 'Aller aux stocks',
  armyChange: "Variation de l'effectif militaire",
  armyGrowthIndicator: 'Renforts > {limit}',
  armyGrowthWarning: 'Hausse supérieure à {limit}. Une armée trop nombreuse peut perturber le jeu.',
  history: {
    title: 'Historique des versions',
    current:
      "Si aucun bâtiment militaire n'est sélectionné, la carte indique pourquoi. Le récapitulatif des modifications occupe toute la largeur. Les instructions sur la carte et les filtres restent disponibles dans l'aide.",
    military:
      "Filtrez les bâtiments militaires sur la carte de Gold et de RttR. Si l'état du bâtiment le permet, modifiez la garnison, les grades des soldats, le stock de pièces et les livraisons.",
    storageHelp:
      "L'aide de RttR précise quel bâtiment peut s'ouvrir si vous perdez votre dernier entrepôt. Les guides français, russe et polonais reprennent le terme utilisé dans l'inventaire pour les assistants.",
    warehouseNames:
      "En solo dans RttR, l'éditeur ouvre en priorité votre quartier général. Les trois premiers grades sont désormais Tireurs, Affranchis et Sous-officiers.",
    review:
      'Dans RttR, le récapitulatif tient compte du type de joueur. Les modifications groupées indiquent le minimum le plus élevé du groupe. Deux grades ont été corrigés en tchèque.',
    dualFormat:
      "L'éditeur reconnaît les sauvegardes de Return to the Roots et permet d'y modifier les stocks, les soldats et les métiers civils. Le français est disponible.",
    links:
      "Ajout de l'allemand, du polonais et de l'espagnol. Chaque langue a sa propre adresse. Le bâtiment sélectionné reste visible lors du changement de langue.",
    languages:
      "Ajout du russe et de l'ukrainien. Les modifications restent en mémoire quand vous changez de langue.",
    drop: "Déposez un fichier dès que l'écran d'accueil apparaît.",
    layout:
      "L'alerte sur les renforts et la confirmation de téléchargement ne se chevauchent plus. Les noms de groupe ont plus de place. La touche Tab mène au raccourci vers les stocks. Le changement de langue conserve la sélection des fichiers.",
    retry:
      "Si le nouveau téléchargement échoue, seule l'erreur apparaît. Les renforts importants sont signalés en haut de la liste des modifications. Les lecteurs d'écran annoncent les numéros des repères et les valeurs initiales.",
    inventory:
      'Les noms du joueur et du bâtiment sont plus lisibles. Un raccourci permet de passer la liste des bâtiments. Les variations des effectifs sont indiquées pour chaque joueur.',
    addition:
      "Vérifiez le résultat après chaque ajout et accédez directement à la première erreur. Le bâtiment sélectionné reste visible après une rotation de l'écran.",
    previous:
      'La carte peut être agrandie. Les modifications sont regroupées par bâtiment. Vous pouvez confirmer chaque téléchargement.',
    initial:
      'Modifiez les marchandises et les cinq grades militaires dans les entrepôts, quartiers généraux et ports de chaque joueur.',
  },
  destination: 'Nom du fichier DOS',
  confirmSaved: 'Confirmer le téléchargement',
  saved: 'Téléchargement confirmé.',
  again: 'Télécharger à nouveau',
  zoomIn: 'Agrandir',
  zoomOut: 'Réduire',
  zoomReset: 'Voir toute la carte',
  addArmy: 'Ajoutez {amount} soldats à chacun des {count} grades, soit {delta} soldats au total.',
  addWorkers:
    'Ajoutez {amount} travailleurs à chacun des {count} métiers, soit {delta} travailleurs au total.',
  addGoods: 'Ajoutez {amount} unités à chacun des {count} articles, soit {delta} unités au total.',
  setArmy: 'Fixez à {amount} le nombre de soldats de chacun des {count} grades.',
  setWorkers: 'Fixez à {amount} le nombre de travailleurs de chacun des {count} métiers.',
  setGoods: 'Fixez à {amount} la quantité de chacun des {count} articles.',
  unknownTotal: 'Incomplet',
  editedBuildings: 'Bâtiments modifiés',
  editedPlayers: 'Joueurs concernés',
  reviewGroup: 'Afficher ou masquer les modifications pour',
  title: 'Éditeur de sauvegardes',
  edition: 'Gold · RttR',
  help: 'Aide',
  close: 'Fermer',
  tagline:
    'Les entrepôts et les bâtiments militaires ont chacun leur carte. Modifiez les stocks, les garnisons et les pièces. Dans RttR, ajustez aussi les effectifs par métier.',
  local: 'Les fichiers restent sur votre appareil',
  unofficial: 'Projet non officiel créé par des joueurs',
  open: 'Ouvrir une sauvegarde',
  folder: 'Ouvrir un dossier',
  example: 'Essayer un exemple',
  drag: 'Ou déposez ici le dossier SAVE, un fichier TRANS ou un fichier .sav.',
  start: 'Premiers pas',
  backup: 'Conservez une copie',
  backupText: 'Enregistrez la partie, quittez le jeu et copiez tout le dossier SAVE en lieu sûr.',
  choose: 'Choisissez un bâtiment',
  chooseText:
    "Ouvrez TRANS900.DAT pour le premier emplacement de Gold ou un fichier .sav pour RttR. L'éditeur reconnaît le jeu. Sélectionnez un numéro sur la carte.",
  play: 'Chargez la copie',
  playText:
    'Vérifiez les modifications et téléchargez la copie. Dans Gold, remplacez le fichier TRANS correspondant et appuyez sur F1. Dans RttR, placez le fichier .sav dans SAVE et chargez-le.',
  format: 'Gold Edition pour DOS 1.51 et Return to the Roots',
  control: 'Commandes',
  dragActive: "Déposez le fichier pour l'ouvrir",
  loading: 'Vérification de la sauvegarde...',
  selectSlot: 'Choisissez une partie',
  cancel: 'Annuler',
  slot: 'Emplacement',
  helpRttr:
    "L'éditeur accepte les fichiers .sav de RttR de version interne 9, 14 ou 15. Dans les ports, les entrepôts et les quartiers généraux, vous pouvez aussi modifier le nombre de travailleurs par métier. Les marchandises et métiers supplémentaires dépendent des extensions actives.",
  helpHeadquarters:
    'Dans les deux jeux, si un joueur possède plusieurs quartiers généraux, chacun a son numéro et ses réserves. Vérifiez le joueur et les coordonnées. Un seul fichier contient toutes les modifications.',
  helpNoStorage:
    "Si vous n'avez plus de quartier général, d'entrepôt ni de port, l'éditeur peut sélectionner un bâtiment d'un autre joueur. Vérifiez à qui il appartient avant de modifier les stocks.",
  helpOwner:
    'Dans Gold, le joueur 1 est indiqué comme étant vous, et les autres comme adversaires. Vérifiez le joueur et les coordonnées avant chaque modification. Les couleurs servent à distinguer les joueurs, pas les alliances.',
  helpChanges:
    'Annuler rétablit la dernière modification, même si vous avez changé de joueur ou de bâtiment. Rétablir les quantités initiales ne concerne que le bâtiment sélectionné.',
  helpGoldScope:
    'Dans Gold, le changement de stock concerne le bâtiment sélectionné sans recalculer toutes les statistiques globales du joueur.',
  helpCounts:
    "Dans Gold, le livre du quartier général indique les personnes en page deux et les réserves en page trois. Lorsque vous modifiez un effectif disponible en saisissant une valeur positive, l'éditeur complète aussi la réserve du quartier général pour ce grade. À la reprise du jeu, des soldats peuvent rejoindre d'autres bâtiments. Dans RttR, une partie du stock peut déjà être réservée. Cette part reste intacte.",
  helpExport:
    'Vérifiez la présence de la copie avant de confirmer le téléchargement. Pour Gold, reprenez exactement le Nom du fichier DOS, même si le navigateur a ajouté (1) ou (2). Dans RttR, gardez la copie .sav à part.',
  overview: 'Carte et bâtiments',
  map: 'Carte des routes',
  buildings: 'Bâtiments',
  players: 'Joueurs',
  building: 'Bâtiment',
  player: 'Joueur',
  you: 'Vous',
  opponent: 'Adversaire',
  hq: 'Quartier général',
  warehouse: 'Entrepôt',
  harbor: 'Port',
  xy: 'Coordonnées',
  soldiers: 'Soldats',
  goods: 'Marchandises',
  total: 'Total',
  chooseMarker:
    'Sélectionnez un numéro sur la carte ou une ligne de la liste pour modifier les stocks.',
  skipped: "Certains stocks n'ont pas pu être vérifiés. Ils ont été écartés.",
  original: 'Au départ',
  quantity: 'Après',
  current: 'Bâtiment sélectionné',
  changes: 'Modifications',
  overviewShort: 'Carte',
  large:
    'Une armée trop nombreuse peut dépasser les capacités du jeu. Faites un essai sur une copie.',
  reserve: 'Réserve',
  reserveAdded: 'Réserve du quartier général +{count}',
  guardHint:
    'Saisissez de 0 à {limit} soldats disponibles par grade. Si vous modifiez un effectif en indiquant une valeur positive, la réserve du quartier général est aussi complétée pour ce grade. Le récapitulatif indique ces défenseurs séparément.',
  armyHint:
    'De 0 à {limit} par grade. Le quartier général peut transférer des soldats dans la réserve.',
  stockHint: 'De 0 à {limit} par article. Saisissez des nombres entiers sans espaces.',
  demo: 'Exemple',
  demoInfo:
    'Les données de cet exemple sont fictives. Ouvrez votre sauvegarde pour en télécharger une copie.',
  batch: 'Modification groupée',
  scope: 'Groupe',
  mode: 'Opération',
  amount: 'Quantité par article',
  add: 'Ajouter',
  set: 'Définir',
  apply: 'Appliquer',
  batchNote: 'Choisissez un groupe et saisissez une quantité pour voir le résultat prévu.',
  groups: {
    building: 'Construction',
    food: 'Vivres et boissons',
    mining: 'Métaux et combustible',
    tools: 'Outils',
    equipment: 'Armes et transport',
    all: 'Toutes les marchandises',
    army: 'Tous les grades',
  },
  bulkErrors: {
    amount: 'Pour ce groupe, saisissez un nombre entier de {minimum} à {limit}.',
    invalid: "Corrigez les valeurs incorrectes avant l'ajout.",
    overflow: 'Cet ajout dépasserait la limite pour au moins un article.',
  },
  items: {
    logs: 'Rondins',
    boards: 'Planches',
    stones: 'Pierres',
    pigs: 'Porcs',
    grain: 'Blé',
    flour: 'Farine',
    fish: 'Poissons',
    ham: 'Jambons',
    bread: 'Pain',
    water: 'Eau',
    beer: 'Bière',
    coal: 'Charbon',
    ironOre: 'Minerai de fer',
    gold: "Minerai d'or",
    iron: 'Fer',
    coins: 'Pièces',
    tongs: 'Pinces',
    axes: 'Haches',
    saws: 'Scies',
    pickaxes: 'Pioches',
    hammers: 'Marteaux',
    shovels: 'Pelles',
    crucibles: 'Creusets',
    rods: 'Cannes à pêche',
    scythes: 'Faux',
    cleavers: 'Couperets',
    rollingPins: 'Rouleaux à pâtisserie',
    bows: 'Arcs',
    swords: 'Épées',
    shields: 'Boucliers',
    boats: 'Barques',
    privates: 'Simples soldats',
    corporals: 'Soldats de première classe',
    sergeants: 'Sergents',
    officers: 'Officiers',
    generals: 'Généraux',
  },
  restore: 'Rétablir les quantités initiales',
  undo: 'Annuler',
  agree: "J'ai copié tout le dossier SAVE en lieu sûr.",
  download: 'Télécharger',
  prepared: "La copie est prête. Vérifiez le téléchargement avant de fermer l'éditeur.",
  discard:
    'Certaines modifications restent sans copie confirmée. Voulez-vous les abandonner ? Annulez pour revenir au téléchargement ou le confirmer.',
  blank:
    'Modifiez une quantité pour la voir ici. Les changements apportés à plusieurs bâtiments sont enregistrés dans un seul fichier.',
  computerEdits:
    'Cette copie contient des modifications pour des joueurs contrôlés par ordinateur ({players}).',
  reviewPlayers: 'Avant de sauvegarder, vérifiez quels joueurs sont concernés ({players}).',
  opposing: 'Cette copie contient des modifications pour un autre joueur.',
  invalid: 'Corrigez les quantités signalées avant de télécharger la copie.',
  fix: 'Corriger',
  rttrHint:
    "Saisissez des nombres entiers jusqu'à {limit}. Respectez le minimum indiqué pour chaque entrée protégée.",
  bulkMinimum: 'Le minimum est de {minimum}. La modification groupée est impossible.',
  reserved: 'Le minimum correspond à la quantité réservée.',
  protectedRank: 'Le minimum protège les soldats réservés ou en armure.',
  keepOriginal:
    'Conservez la quantité initiale de {original}. Le minimum dépasse la limite de saisie.',
  whole: 'Saisissez un nombre entier de {minimum} à {limit}.',
  errors: {
    format:
      'Format non reconnu. Ouvrez un fichier TRANS de Gold pour DOS 1.51 ou une sauvegarde .sav compatible de RttR.',
    truncated: 'La sauvegarde est incomplète. Choisissez une copie intacte.',
    inconsistent: 'Les données de la sauvegarde sont incohérentes. Choisissez une copie intacte.',
    empty: "Aucun bâtiment de stockage actif n'a pu être vérifié.",
    invalidChange: 'Vérifiez les quantités modifiées.',
    verification: "La vérification de la copie a échoué. Aucun fichier n'a été téléchargé.",
    size: 'Taille de fichier inattendue. Choisissez une sauvegarde complète.',
    read: 'Lecture impossible. Essayez une copie locale.',
    folders: 'Déposez un seul dossier SAVE à la fois.',
    download: 'Le téléchargement a échoué. Réessayez.',
  },
  missing: {
    messages: 'MAILS contient les messages. Ouvrez le fichier de stocks correspondant.',
    related: 'Ce fichier accompagne la sauvegarde. Ouvrez le fichier de stocks correspondant.',
    zip: "Décompressez l'archive ZIP avant d'ouvrir le dossier SAVE.",
    unknown:
      'Sélectionnez un fichier TRANS comme TRANS900.DAT, un fichier .sav de RttR ou le dossier SAVE complet.',
  },
} satisfies Dictionary;
