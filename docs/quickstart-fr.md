# Éditeur de sauvegardes de The Settlers II Gold Edition et Return to the Roots

[Ouvrir l'éditeur en français](https://hylmarj.github.io/settlers2-savegame-editor/fr/) · [Guide illustré](https://hylmarj.github.io/settlers2-savegame-editor/fr/guide/)

**Faites une copie de tout le dossier SAVE avant de commencer.** Enregistrez votre partie, quittez le jeu et conservez la copie en lieu sûr. Les fichiers restent sur votre appareil. Fermer la page entraîne la perte des modifications qui n'ont pas été téléchargées.

Pour travailler sans Internet, téléchargez `Settlers-II-Editor-vX.Y.Z.html` dans la rubrique **Assets** de la [page de la dernière version](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest). `X.Y.Z` représente le numéro de version. Ouvrez le fichier dans votre navigateur. Si l'interface est en anglais, choisissez **Français** dans le menu en haut à droite. Le bâtiment sélectionné, les valeurs saisies et l'historique restent en mémoire quand vous changez de langue. **Essayer un exemple** ouvre des données fictives. Le téléchargement est désactivé pour cet exemple.

![Premiers pas](images/welcome-fr.jpg)

## Return to the Roots (.sav)

1. Cliquez sur **Ouvrir une sauvegarde** ou déposez le fichier `.sav` sur la page. L'éditeur reconnaît le jeu et accepte les versions internes 9, 14 et 15 de RttR. Une version de développement plus récente peut employer un autre format. Changer l'extension ne convertit pas un fichier.
2. Vérifiez le jeu, le joueur et les coordonnées. Sélectionnez un quartier général, un entrepôt ou un port. Modifiez les marchandises, les soldats et le nombre de travailleurs par métier. Les marchandises et métiers supplémentaires dépendent des extensions actives.
3. Essayez de modifier le nombre de planches dans un port. Si 18 planches sur 20 sont disponibles et que vous saisissez 25, vous disposerez de 23 planches. Deux restent réservées. Le total du joueur augmente de cinq. Les cargaisons des expéditions et les unités déjà sur le terrain restent intactes.
4. Vérifiez les modifications, confirmez que vous avez fait une sauvegarde et téléchargez la copie. Vérifiez le téléchargement. Placez le nouveau fichier `.sav` sous un nom distinct à côté de l'original. Ouvrez-le dans la version correspondante de RttR. Contrôlez les stocks du bâtiment et le total du joueur, enregistrez la partie et rechargez-la. En cas de problème, revenez à la copie de sécurité.

![Port dans RttR après modification du stock de planches. Total 25, disponibles 23, minimum 2.](images/rttr-fr.jpg)

Dans la barre de sélection du bâtiment, cliquez sur **Métiers civils** pour accéder à la liste des professions. **Jambon (boucherie)** provient de la boucherie et **Jambon (élevage)** de la porcherie.

Le minimum protège les stocks réservés et les soldats qui portent déjà une armure. Il vaut pour les modifications individuelles et groupées. Si une bûche et deux planches sont réservées, la valeur minimale pour tout le groupe est de 2.

Si vous êtes le seul joueur humain, l'éditeur sélectionne votre quartier général en priorité. Si vous l'avez perdu, il ouvre votre premier entrepôt ou port disponible. En solo, le récapitulatif signale les modifications chez les joueurs contrôlés par ordinateur, même si vous ne figurez pas en tête de liste. Si plusieurs personnes jouent, il indique le nom de tous les joueurs concernés.

Si vous n'avez plus de quartier général, d'entrepôt ni de port, l'éditeur peut sélectionner un bâtiment d'un autre joueur. Vérifiez à qui il appartient avant de modifier les stocks.

Le port apparaît dans la liste une fois sa construction terminée. Un emplacement portuaire indique où vous pouvez construire un port. Le chantier naval sert à construire des navires.

Pour `Island.sav`, l'éditeur propose le nom `Island-edited.sav`. Conservez les deux fichiers et chargez la copie modifiée dans la même version de RttR.

À la reprise de la partie, RttR 0.9.5 augmente ou diminue progressivement le nombre d'assistants dans chaque entrepôt pour le ramener à 100.

Dans les deux jeux, si un joueur possède plusieurs quartiers généraux, chacun a son numéro et ses réserves. Vérifiez le joueur et les coordonnées. Un seul fichier contient toutes les modifications.

## Bâtiments militaires

La partie s'ouvre sur les entrepôts. Passez aux bâtiments militaires et filtrez la carte par joueur, type ou état. Les places réservées sont déjà déduites. Les deux cartes partagent le même historique. Toutes les modifications sont enregistrées dans un seul fichier.

Choisissez un grade et confirmez la modification. Les flèches seules ne modifient pas la garnison. Vérifiez les bâtiments et les restrictions avant de valider une modification groupée. Vous pouvez annuler le tout en une seule fois.

Dans Gold, laissez au moins un soldat dans chaque bâtiment occupé. La désactivation des livraisons annule les commandes en attente. Les pièces déjà en route arriveront à destination.

Certaines commandes sont bloquées en raison des livraisons, de l'état des soldats ou des événements en cours. Selon les réglages militaires, le jeu peut renvoyer des soldats à l'entrepôt après le chargement.

Dans RttR, laissez au moins un soldat dans chaque bâtiment occupé. Seuls les soldats en bonne santé et sans mission sont modifiables. Une pièce en route occupe une place et bloque le bouton des livraisons jusqu'à son arrivée.

**Capacité de la tour de garde.** Dans les deux jeux, la tour peut accueillir 6 soldats et contenir 4 pièces. Avec deux places réservées et une pièce en route, la tour peut contenir au maximum 4 soldats (4/6) et 3 pièces (3/4). Sans réservation ni commande, les limites passent à 6/6 et 4/4. Certaines options peuvent rester verrouillées.

### Modifications groupées

Choisissez un joueur et une opération. Seuls les bâtiments correspondant aux filtres de la carte sont inclus. Si vous choisissez tous les joueurs, vos adversaires sont inclus. Vérifiez le nombre de bâtiments et de soldats avant de confirmer.

Un poste de garde abrite un soldat et dispose de deux places libres. Complétez la garnison avec deux généraux pour conserver le soldat. Si vous changez uniquement le grade du soldat initial, vous aurez un seul général. Une seule annulation rétablit toutes les garnisons du lot.

Les bâtiments avec restrictions sont ignorés. Avec Leather Economy, la réserve est distincte des armures portées.

**Armures en réserve** · Le jeu équipe les soldats. Les soldats en armure gardent leur grade et ne peuvent pas être retirés. Une commande réserve une place et bloque le réglage de livraison des armures jusqu'à son arrivée.

![Une forteresse avec deux soldats et trois pièces dans RttR.](images/military-fr.jpg)

## Gold Edition pour DOS 1.51 (.DAT)

Dans Gold, les métiers civils regroupent 24 professions et les mules. Seuls les effectifs disponibles dans ce bâtiment changent. Les ouvriers en activité gardent leur poste. Les quantités peuvent évoluer dès la reprise de la partie.

Dans Gold, le changement de stock concerne le bâtiment sélectionné sans recalculer toutes les statistiques globales du joueur.

1. Choisissez **Ouvrir une sauvegarde**. Sélectionnez `TRANS900.DAT` pour le premier emplacement ou `TRANS901.DAT` pour le deuxième. Vous pouvez aussi cliquer sur **Ouvrir un dossier**, choisir `SAVE` puis une partie dans la liste.
2. Sélectionnez un numéro sur la carte ou une ligne de la liste. Par convention, le joueur 1 porte la mention **Vous** et les autres la mention **Adversaire**. Vérifiez le joueur et les coordonnées. Les couleurs servent à distinguer les joueurs sans tenir compte des alliances.
3. Saisissez des nombres entiers sans espaces. Dans chaque bâtiment de stockage, vous pouvez indiquer de 0 à 30 000 unités par marchandise et de 0 à 9 999 soldats par grade. Commencez par de petites quantités.
4. Dans **Modifications**, dépliez les bâtiments et contrôlez les valeurs. Confirmez que vous avez fait une sauvegarde et téléchargez le fichier. Vérifiez sa présence avant de cliquer sur **Confirmer le téléchargement**. S'il manque, choisissez **Télécharger à nouveau**.
5. Comparez **Fichier source** et **Nom du fichier DOS**. Les fichiers `TRANS901(1).DAT` et `TRANS901.DAT` peuvent correspondre à deux parties différentes. Remplacez uniquement le fichier TRANS correspondant dans le dossier de travail. Utilisez le nom DOS affiché par l'éditeur, même si le navigateur a ajouté `(2)`. Conservez les fichiers associés à cette partie.
6. Appuyez sur F1 dans le jeu et ouvrez le même emplacement. Vérifiez le bâtiment choisi, la réserve et les autres joueurs. Enregistrez dans un emplacement libre, rechargez et comparez les bâtiments par joueur et coordonnées. Les numéros sur la carte peuvent changer. En cas de doute, restaurez tout le dossier de sauvegarde.

### Soldats disponibles et défenseurs du quartier général

Dans Gold, le livre du quartier général indique les soldats disponibles en deuxième page et la réserve en troisième page. Si vous modifiez l'effectif d'un grade en saisissant un nombre positif, l'éditeur complète aussi la réserve de ce grade jusqu'à l'effectif prévu dans le jeu. S'il manque un défenseur et que vous saisissez 100, vous aurez 100 soldats disponibles et un défenseur de plus. Saisir 0 ou laisser un grade inchangé préserve sa réserve.

La rubrique **Modifications** indique séparément les défenseurs ajoutés. Ils comptent dans la variation de l'effectif du joueur. L'alerte du bâtiment se fonde sur les cinq champs de l'inventaire. À la reprise de la partie, le jeu peut envoyer des soldats dans d'autres bâtiments.

![Carte, quartier général sélectionné, stocks et liste des modifications](images/editor-fr.jpg)

## Chercher des stocks

Dans Chercher des stocks, choisissez un joueur et recherchez une ressource ou sélectionnez-la dans la liste. Chaque ligne correspond à un bâtiment. Les boutons plus augmentent la quantité actuelle. Le rétablissement concerne uniquement la ressource choisie dans les lignes visibles. Vous pouvez l'annuler en une seule fois.

![Planches du quartier général et des entrepôts du joueur sélectionné.](images/finder-fr.jpg)

## Modifier plusieurs bâtiments

- Agrandissez la carte jusqu'à 400 %. Déplacez-la avec le doigt ou les touches fléchées quand la carte a le focus. Après les commandes de zoom, utilisez **Aller aux stocks** pour atteindre directement le premier grade militaire.
- **Définir** remplace chaque valeur du groupe choisi. **Ajouter** augmente chacune de la quantité indiquée. En ajoutant 10 soldats à chacun des cinq grades, vous obtenez 50 soldats disponibles de plus. Dans Gold, les éventuels défenseurs supplémentaires du quartier général s'y ajoutent. Vérifiez le bâtiment et le résultat prévu avant de cliquer sur **Appliquer**.
- **Annuler** rétablit la dernière modification, même après un changement de joueur ou de bâtiment. **Rétablir les quantités initiales** concerne uniquement le bâtiment sélectionné. **Aller à la première quantité incorrecte** fonctionne aussi dans un groupe replié.
- Après une nouvelle modification, téléchargez et confirmez une nouvelle copie avant de fermer l'éditeur.

## Alertes militaires

Une alerte apparaît si le nombre de soldats d'un bâtiment de stockage augmente et dépasse 1 000 après modification. Passer de 990 à 1 010 déclenche cette alerte. Passer de 1 200 à 1 100 ne la déclenche pas.

Une autre alerte signale un gain net de plus de 1 000 soldats pour un joueur, tous bâtiments confondus. Ajouter 600 soldats dans chacun des deux entrepôts du même joueur donne **+1 200**. Transférer 600 soldats de l'un à l'autre laisse le total inchangé. Ces seuils sont des précautions. Les limites exactes du jeu restent inconnues. Le téléchargement reste possible.

## Si un fichier ne s'ouvre pas

- Décompressez l'archive ZIP avant de choisir un fichier. Si le navigateur ne propose pas de dossier ou si deux copies ont le même nom, la même taille et la même date de modification, ouvrez le fichier voulu séparément.
- Dans Gold, `S900` est accepté si le fichier contient les données TRANS du premier emplacement. `MAILS900.DAT` contient les messages. Les bâtiments dont les coordonnées sont ambiguës peuvent être écartés.
- Dans RttR, utilisez une sauvegarde complète dans un format pris en charge. Gardez l'original jusqu'à ce que le jeu ait chargé la nouvelle copie.

## Travailler avec le code source

Installez Node.js 24 et ouvrez dans VS Code le dossier contenant `package.json`. Lancez `npm run setup` dans le terminal, puis `npm start` lors des utilisations suivantes. Sous PowerShell, utilisez `npm.cmd` si le script npm est bloqué. Pour vérifier le projet, installez Git et lancez `npm ci`, `npm run browsers` puis `npm run check`.

[Historique des versions](changelog.html#fr) · [Guide de développement](architecture.md)
