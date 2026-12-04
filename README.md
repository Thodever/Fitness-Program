# Remise en forme — Gestionnaire de programme

Application web simple pour planifier vos séances de remise en forme : créez des séances avec exercices, séries et répétitions, et marquez-les comme terminées. Les données sont enregistrées localement dans votre navigateur (localStorage) — aucune installation ni serveur requis.

## Fonctionnalités

- Créer, modifier et supprimer des séances (nom, date, heure, notes)
- Bibliothèque d'exercices proposés (19 exercices par groupe musculaire) avec description courte
- Pour chaque exercice : charge à renseigner (kg ou texte libre), nombre de séries et de répétitions
- Marquer une séance comme terminée (et revenir en arrière)
- Filtres : à venir, aujourd'hui, terminées, toutes
- Statistiques : séances à venir, terminées et volume total de répétitions
- Interface responsive (mobile et ordinateur), entièrement en français

## Lancer l'application

Aucune dépendance. Ouvrez simplement `index.html` dans un navigateur, ou servez le dossier :

```bash
python3 -m http.server 8000
```

Puis ouvrez http://localhost:8000.

## Structure

```
index.html   — page principale et fenêtre de création de séance
styles.css   — styles (thème clair, responsive)
app.js       — logique : bibliothèque d'exercices, stockage localStorage, filtres, rendu, formulaire
```

## Données

Les séances sont stockées sous la clé `remise-en-forme:sessions` du localStorage du navigateur. Vider les données du site réinitialise le programme.
