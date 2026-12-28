# Bimoh — site vitrine

Site statique en HTML, CSS et JavaScript, sans dépendance ni étape de compilation.
Ouvre `index.html` dans un navigateur, ou dépose le dossier tel quel sur n'importe quel hébergeur.

## Structure

```
index.html            page d'accueil
css/style.css         styles (jetons de couleur et rayons en haut du fichier)
js/main.js            menu mobile, menus déroulants, langue, carrousel, adresse animée
assets/fonts/         Baloo 2 et Inter en local (woff2)
assets/logo/          logos SVG redessinés d'après la charte
assets/img/           illustrations des catégories, filigrane, favicon
```

## Remplacer les emplacements photo

Chaque emplacement est un bloc `.ph` avec une note qui décrit la photo attendue.
Pour mettre une vraie image, ajoute une balise `<img>` à l'intérieur du bloc :

```html
<div class="ph ph--split">
  <img src="assets/img/ma-photo.jpg" alt="Description de la photo">
</div>
```

L'image se recadre automatiquement. Tu peux alors supprimer la note `.ph-note`.

- Hero : quand une photo est ajoutée, un voile sombre s'active pour garder le titre blanc lisible.
- Section « Toute ta boutique tient dans ta poche » : capture de l'application au format portrait (environ 9:19,5).

## Couleurs (charte Bimoh)

| Rôle | Valeur |
|---|---|
| Dégradé principal (45°) | `#FF9E5E` → `#FF7B6B` → `#FF5C78` |
| Fond de l'en-tête, du hero et des sections 2 et 3 | `#FFEDEB` |
| Section application | marine `#1E3A5F` |
| Texte, section témoignages, pied de page | encre `#22201C` |
| Liens et petits textes orange | `#C2410C` |

Sur le dégradé, le texte blanc est réservé aux titres (24 px et plus). Les boutons dégradés ont un texte encre.

## À faire

- Remplacer les logos par les SVG officiels du dossier `charte/` s'ils diffèrent.
- Ajouter les photos, la capture de l'application et les vrais témoignages.
- Relire et valider les réponses de la FAQ (tarifs, moyens de paiement).
- Brancher la traduction anglaise : le sélecteur FR/EN change pour l'instant le libellé et l'attribut `lang` (voir `js/main.js`).
- Remplacer les liens `#` par les vraies pages.
