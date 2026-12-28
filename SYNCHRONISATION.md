# Synchroniser les widgets

## Mise en ligne

Depuis api, sur le compte Cloudflare du projet, appliquer le schéma avant le Worker.

```powershell
npx wrangler d1 execute notion-study-db --remote --file=schema.sql
npx wrangler deploy
```

Publier ensuite les fichiers du site sur GitHub Pages. Conserver les secrets existants et le même compte propriétaire. La table widget_snapshots contient les données en JSON, dont le numéro étudiant. Les jetons Google restent dans le système de sessions existant.

## Première utilisation

1. Ouvrir le planning dans le même contexte Notion que les autres widgets. Le stockage peut être séparé entre navigateur et application. Associer Google Agenda sur chaque appareil.
2. Dans **Mes appareils**, exporter les données locales de chaque appareil et contrôler les fichiers avant toute récupération.
3. Sur le PC, choisir **Initialiser depuis ce PC**. Une deuxième initialisation est refusée.
4. Sur la tablette, choisir **Récupérer sur cet appareil**. La confirmation remplace les données des huit widgets, y compris les catégories absentes du PC. Une sauvegarde locale est conservée. Reporter manuellement les éléments propres à la tablette depuis son export.

Les changements restent sur l’appareil hors ligne. La synchronisation reprend au retour du réseau et toutes les 30 secondes quand les widgets sont visibles. Il faut un navigateur compatible avec Web Locks et un stockage partagé entre widgets. La lecture audio en cours continue sur sa piste.

Les modifications de catégories différentes sont combinées. En cas de conflit dans une même catégorie, la synchronisation se suspend. Exporter le contenu local, récupérer la version serveur puis ressaisir les changements à conserver. La récupération remplace toutes les catégories. Les exports JSON servent de copie consultable, sans réimport automatique.
