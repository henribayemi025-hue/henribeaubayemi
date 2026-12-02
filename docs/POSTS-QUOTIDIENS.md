# Un post par jour — méthode

Ordre de Beau, 13/10 : « chaque jour tu dois poster UN truc, flyer OU vidéo,
la qualité doit être extraordinaire ; Facebook, Instagram, TikTok ».

## Rythme
- **02/12, Beau : varier les produits** (Accounting, Léo, Learn, Mon argent, place de marché) **et les formats** (flyers + mini-vidéos qui montrent comment ça marche). Jamais deux fois la même idée.
- **01/12, Beau : TROIS posts par jour**, tous publiés le jour même (flyers ou mini-vidéos, je choisis). **Beau valide chaque post avant programmation** (je lui envoie le fichier, il dit ok). Facebook, Instagram, TikTok par moi (Metricool) ; **LinkedIn par Beau lui-même**. Ce qui suit (un post par jour) est remplacé.
- Jeudi et samedi : une **vidéo** (vertical 1080×1920, 15 à 25 s).
- Les autres jours : un **flyer** (image 1080×1350, une seule idée).
- Un post = un message = un seul appel à l'action (« Ouvre ta boutique sur Finjaro »).

## Sujets (priorité Accounting, Beau 13/10)
Sur Facebook, Instagram, TikTok et YouTube, au moins deux posts sur trois parlent de Finjaro Accounting, avec de vrais
écrans d'un compte de test. Le post du 14/10 (afficher son prix) est le dernier
de la place de marché avant le prochain.

## Fabrication
- Vidéo : `docs/videos/outil/` (page HTML + Playwright + ffmpeg, voix ElevenLabs
  ou Piper), vraies photos de vendeuses et vrais écrans seulement.
- Flyer : page HTML rendue en PNG par Playwright (mêmes couleurs : crème,
  terracotta, laiton ; grands titres).

**Avant tout : lire `docs/MARKETING.md`** (Beau, 14/10 : « dis ce que les vendeurs veulent, pas nos règles internes »). Ce qui suit en est le complément.

## Avant de faire un post : l'objectif, puis un titre qui parle (Beau, 14/10)
Beau a jugé nuls deux titres : « Ton prix dans ta monnaie, celui de l'acheteur dans la sienne » (une fonction,
abstraite) et le titre éclaté du flyer. Règle :
1. **Écrire l'objectif en une ligne AVANT de dessiner** : qui on veut attirer (commerçante, vendeuse, acheteuse),
   pour faire quoi (ouvrir sa boutique, essayer Accounting, acheter), avec quel produit (Finjaro, Finjaro Accounting, Léo).
2. **Le titre dit ce que c'est et ce qu'on y gagne, avec le nom du produit** : une phrase qui se comprend seule, à
   l'impératif, courte. Pas de mot d'initié, pas de demi-phrase, pas de titre coupé sur trois lignes.
   - Accounting : « Gère ton stock et tes finances avec Finjaro Accounting. Gratuit pour démarrer. »
   - Boutique : « Ouvre ta boutique sur Finjaro et vends avec tes propres photos. »
3. **Seulement des promesses vraies** : « gratuit pour démarrer » est écrit dans l'application d'Accounting ; jamais « gratuit à vie »,
   jamais un prix, jamais de date de fin (décisions du 13/10).
4. Un seul appel à l'action, le lien avec `?src=` pour mesurer (`finjaro.net/?src=…`, `accounting.finjaro.net/?src=…`).
5. Contrôle avant de programmer : lire le titre à voix haute ; s'il ne se comprend pas sans la vidéo, le réécrire.

## Contrôle avant de programmer (rien ne part sans ces cinq vérifications)
1. Chaque image est regardée (cadrage, texte lisible à 390 px, aucun visage coupé).
2. Aucune photo prise sur le web ; aucun visuel de démonstration `/demo-products/`.
3. Aucun chiffre non mesuré ; un exemple est écrit « exemple ».
4. Aucun texte qui enferme Finjaro dans un pays ; jamais « diaspora ».
5. Sous-titres présents pour la vidéo (beaucoup la regardent sans le son).

## Publication
- **02/12 : Drive refuse le partage public** → on dépose JPEG/MP4 dans le bucket public `photos/social` par la fonction `studio-voix` (action `deposer`, jeton du studio) : `docs/videos/outil/depose.sh <fichier> <nom>` rend l'URL à donner à Metricool.
- **01/12 : ce qui marche.** Metricool refuse désormais les images hébergées sur finjaro.net (« security policy »). On dépose le fichier sur Google Drive (partagé « tout le monde avec le lien ») et on donne ce lien à Metricool, qui le copie chez lui. **JPEG, pas PNG** : TikTok refuse le PNG (tous les flyers de novembre ont échoué sur TikTok pour cette raison).
- Hébergement du fichier : `public/social/` (adresse publique du site), puis
  Metricool le récupère. Le fichier peut être retiré du dépôt ensuite.
- Programmation par Metricool (offre **gratuite**, aucun upgrade sans le mot de
  Beau) : page Facebook, Instagram (Reel ou image), TikTok et YouTube (Short)
  de Finjaro, à 18 h (Paris) par défaut. Beau peut annuler dans Metricool.
  LinkedIn passe par **Typefully** (offre gratuite, page entreprise de Finjaro,
  quota mesuré le 13/10 : 10 publications par mois). Réservé à **Léo**
  (Beau, 13/10 : « sur LinkedIn, ça doit être les posts reliés à Léo »),
  au plus 2 posts par semaine, après relecture de Beau par e-mail pour les deux
  premiers.
- Limite à vérifier : 20 posts programmés par mois dans l'offre gratuite (source
  non officielle). Si elle bloque, qualité d'abord, rythme réduit.
- Chaque post est noté au carnet (date, format, réseaux) ; les statistiques
  mesurées le lendemain (vues, partages) vont dans le compte rendu du soir.

## Ce que je ne peux pas faire
Regarder une vidéo comme un humain. J'étudie des analyses, des guides et les
statistiques de nos propres posts, et j'ajuste.

## Ce que disent les posts déjà faits (lu le 14/10)

Seul TikTok a pu être lu : **25 publications** (14 vidéos et 11 photos) du 03/08 au
13/10, chiffres de Metricool rendus tels quels et recoupés avec le compteur de la page
TikTok (25 vidéos). Total des vues : 75 662. Compte : 98 abonnés, 394 abonnements,
4 384 J'aime au total. *(Erreur corrigée le 14/10 : j'avais écrit 26.)* LinkedIn exige une connexion ; Instagram, Facebook et YouTube ne
renvoient aucun post (anciens non importés ou page non lisible).

| Date | Post (début) | Durée | Vues | J'aime |
| --- | --- | --- | --- | --- |
| 02/09 | « Même quand tu tombes, nous sommes là. » | 25 s | 20 987 | 2 058 |
| 28/09 | « Tu galères à trouver une coiffeuse… » | 38 s | 15 837 | 27 |
| 28/08 | « Finjaro beyond your dreams » | 60 s | 10 410 | 14 |
| 06/08 | « Devenez vendeur… 100 % gratuite » | 43 s | 9 046 | 16 |
| 04/09 | « Il n'y a pas de limites à ce qu'on peut faire. Au-delà des rêves. » | 20 s | 8 433 | 1 896 |
| 13/10 | « Ton business sans Finjaro vs avec Finjaro » | 13 s | 544 | 4 |
| 04/10 | « Mon pouce quand je suis sur Finjaro à 2h du mat » | 10 s | 401 | 10 |
| 02/10 | « Et si vous pouviez tout contrôler ? » (Accounting) | 34 s | 309 | 13 |

**Ce qu'on en tire** (lecture prudente : on ne voit ni les images ni le public) :
- Les deux posts les plus aimés (2 058 et 1 896 J'aime) sont de courtes phrases de marque,
  20 à 25 s, signées « Au-delà des rêves » : on les refait dans cet esprit.
- Une vidéo très vue peut être très peu aimée (15 837 vues, 27 J'aime) : les vues seules
  ne disent pas si le message touche.
- Les posts d'octobre ne dépassent pas 544 vues : la cadence n'a pas suffi, le contenu doit changer.
- À ne plus écrire : « des milliers de clients vous attendent déjà » (08/09, chiffre non
  mesuré), les marques tagguées (Amazon, SHEIN, AliExpress), les hashtags de pays
  (CLAUDE.md §1), le jeu « gagne 1 000 FCFA en invitant 100 personnes » (05/08).
- Profil : la bio TikTok contient un drapeau de pays ; le nom de la page Facebook contient
  une ville. À corriger par Beau (CLAUDE.md §1).


## Semaine du 04 au 10/11 (fait le 04/11)
Sept flyers : 04, 05, 07, 08, 10 = Accounting ; 06 et 09 = place de marché. Fabrication : fond abstrait ElevenLabs (1 génération, 190 crédits), texte rendu par une page HTML (Outfit + Plus Jakarta Sans, orange #ff6b00, terracotta foncé #c2410c) pour que le français soit exact. Programmés à 18 h Paris sur Facebook, Instagram (déclaré « généré par IA » pour le fond) et TikTok ; légende avec `?src=flyerJJMM`. Metricool n'a pas de post en attente avant cela. Les jeudi et samedi devraient être des vidéos : non faites cette semaine. À mesurer : visites avec `?src=flyer…`.

## Mesurer l'effet des posts (base de départ du 04/11, avant le premier flyer)

> **16/11 — ROBOTS : compter sur `public.events_humains`, jamais sur `events`.** Sur 30 jours, 97 % des « visiteurs » étaient des robots d’hébergeurs américains (voir `docs/ANALYSE-TRAFIC.md`). La vue `events_humains` (migration 0248) les écarte ; elle a les mêmes colonnes que `events`. Les chiffres de la base de départ du 04/11 ci-dessous comptent les robots : ne les comparer qu’à des chiffres refaits sur la vue.
**Place de marché** (table `events`, type `visit`, visiteurs uniques = `meta->>'anon_id'`) : 27/10 : 19 ; 28/10 : 92 ; 29/10 : 27 ; 30/10 : 128 ; 31/10 : 357 ; 01/11 : 131 ; 02/11 : 127 ; 03/11 : 521. Presque tout « direct » (7 jours : 1 345 uniques directs, 2 venus de Google, 1 de Facebook), **0 avec étiquette `src`** (5 événements `v1410` en 30 jours). 0 commande depuis le 17/10. Les pics du 31/10 et du 03/11 ne viennent d'aucun post connu : à ne pas attribuer sans preuve.
**Réseaux** (Metricool, brand 7400752) : abonnés TikTok 101, Instagram 220, Facebook 158 ; vues de la page Facebook 6 à 14 par jour (100 le 29/10, jour du dernier post) ; vues Instagram 0 à 2 par jour.
**Accounting** (tables partagées, comptage seulement) : 9 espaces réels, 0 actif sur 7 jours, 1 sur 30 jours, dernier geste 17/10 ; `finia_visites` : 9 visites au total, la dernière le 21/10.
**Méthode** : chaque flyer a son étiquette `?src=flyerJJMM`. Le lendemain : visites avec cette étiquette (`events.meta->>'src'` pour finjaro.net, `finia_visites.src` pour Accounting), abonnés et vues Metricool, comparés à cette base. Un post n'est dit « efficace » que si ses visites étiquetées sont comptées ; sinon on écrit « aucun effet mesuré ».
**Correction du 04/11** : j'avais écrit « 0 visite » en lisant `finia_visites`, qui ne compte que les visites d'Accounting. Les visites de la place de marché sont dans `events`.
