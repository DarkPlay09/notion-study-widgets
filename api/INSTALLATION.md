# Planning Dark Academia • Installation

Le Worker remplace la connexion par popup pour le calendrier. Les autres widgets restent sur GitHub Pages. Le code cible uniquement le propriétaire du compte. Prévoir Node 24, Git et PowerShell. Les commandes partent du dépôt où les huit patchs ont été appliqués. N’envoyer aucun secret dans Git ou dans une capture.

## 1 • Cloudflare

Dans notion-study-api → Settings → Variables and secrets → Add, sélectionner Secret pour chaque valeur, puis enregistrer en production.

- GOOGLE_CLIENT_SECRET correspond au secret du client Web Google dont l’identifiant commence par 88919424108-jfvo. Si nécessaire, remplacer le client_id public dans worker.mjs par celui du client choisi.
- OWNER_EMAIL correspond à l’adresse principale du compte Google autorisé, sans alias.
- TOKEN_KEY contient 32 octets aléatoires encodés en Base64. Générer localement avec PowerShell. Coller depuis le presse-papiers dans Cloudflare puis vider celui-ci.

~~~powershell
$keyBytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($keyBytes)
$rng.Dispose()
Set-Clipboard -Value ([Convert]::ToBase64String($keyBytes))
[Array]::Clear($keyBytes,0,32)
~~~

Après collage, exécuter `Set-Clipboard -Value " "`. Conserver cette clé dans un gestionnaire de mots de passe. Sa modification rend les sessions existantes illisibles.

## 2 • Google Cloud

Dans https://console.cloud.google.com/auth/clients ouvrir le client Web déjà utilisé. Ajouter cette URI de redirection exacte et enregistrer sans supprimer les anciennes origines.

https://notion-study-api.loiccarlier45.workers.dev/oauth/callback

Activer Calendar API. Autoriser openid, email, https://www.googleapis.com/auth/calendar.events et https://www.googleapis.com/auth/calendar.calendarlist.readonly. En mode test ajouter le propriétaire comme testeur. Google peut limiter les jetons de renouvellement à sept jours en test. Vérifier les conditions de publication avant de changer d’audience.

## 3 • Déploiement

Vérifier le compte, le nom du Worker et comparer le database_id de wrangler.jsonc au tableau de bord D1. Remplacer la valeur si nécessaire. Cette configuration désactive les journaux d’invocation pour éviter la conservation des URL OAuth et installe une purge horaire. Elle remplace le Hello World. Vérifier tout autre réglage manuel avant de publier.

~~~powershell
Set-Location api
node test.mjs
node client-test.mjs
npx wrangler@4 login
npx wrangler@4 d1 info notion-study-db
npx wrangler@4 d1 execute notion-study-db --remote --file=./schema.sql
npx wrangler@4 deploy
Invoke-RestMethod https://notion-study-api.loiccarlier45.workers.dev/health
Set-Location ..
~~~

Attendre ready=true. Cela confirme la table et la présence de la configuration, sans valider le secret auprès de Google. Publier ensuite la branche GitHub Pages selon le fonctionnement du dépôt. Garder la même intégration Notion. Si nécessaire, recharger le bloc.

## 4 • Association et recette

1. Cliquer sur Connecter puis copier le lien https://notion-study-api.loiccarlier45.workers.dev/oauth/start dans Firefox. Ne pas ouvrir dans un navigateur intégré. Accepter les autorisations avec le compte propriétaire.
2. Coller le code privé dans le widget et cliquer sur Associer. Fermer l’onglet et vider le presse-papiers. Chaque code expire après cinq minutes et sert une seule fois.
3. Vérifier semaine, week-end, sélection d’agenda, puis créer, modifier et supprimer un événement sur un agenda de test. Vérifier aussi les changements depuis le téléphone après actualisation. L’import de l’ancien planning crée des séries hebdomadaires. Ne pas le lancer pour tester la connexion.
4. Redémarrer Notion, vérifier la restauration puis tester après une heure. Associer séparément Web et Desktop si les espaces de stockage diffèrent. Si le stockage est bloqué ou effacé, une nouvelle association sera nécessaire. La session expire au bout de 30 jours au maximum.
5. Tester la déconnexion. Elle supprime la session de cet appareil côté Worker et localement. Pour retirer tous les accès, révoquer l’application dans le compte Google puis supprimer les sessions de cette application dans D1 avec DELETE FROM sessions. Ne faire cela que pour déconnecter tous les appareils.

## Limites et diagnostic

Le navigateur garde un identifiant de session porteur dans localStorage. Tout script exécuté sur la même origine peut le lire. Utiliser uniquement une origine de confiance et contrôler les autres projets et scripts hébergés sur darkplay09.github.io, y compris Lucide chargé depuis un CDN. Les jetons Google sont chiffrés dans D1. La synchronisation se fait pendant l’utilisation. Aucune garantie de stockage durable dans Notion.

- redirect_uri_mismatch indique une URI ou un client incorrect.
- 403 peut signaler un mauvais compte, une permission manquante ou une origine bloquée. Ne pas autoriser les origines null ou génériques.
- 401 demande une nouvelle association. Pour un code expiré, reprendre depuis le lien Firefox.
- 503 demande de vérifier le binding DB, la table et TOKEN_KEY.
- Pour revenir en arrière, restaurer le précédent déploiement Worker et les fichiers du widget depuis la branche initiale. La migration SQL est additive.

Références Google et Cloudflare
https://developers.google.com/identity/protocols/oauth2/web-server
https://developers.google.com/identity/protocols/oauth2
https://developers.cloudflare.com/workers/configuration/secrets/
