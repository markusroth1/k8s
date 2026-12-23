# Headlamp im Lab (Variante 2: ArgoCD + Theme-Plugin, Token-Login)

## Was drin ist
- `ansible/roles/headlamp_render/`  eigene Rolle, unabhängig von `sso_render` (überschreibt keine deiner Dateien)
- `ansible/playbooks/headlamp.yml`  Playbook (mit `become: false`)
- `plugin-src/openshift-look/`      Quellcode des Theme-Plugins (nur zum späteren Ändern/Neu-Bauen)

Die Rolle rendert mit `lab_domain` aus dem Inventar:
- 03_clusters `cka/headlamp/`: Plugin-ConfigMap, ServiceAccount + ClusterRoleBinding, Certificate (`lab-ca`), IngressRoute `headlamp.<domain>`
- 04_argocd `applications/headlamp.yaml`: zwei Applications (`headlamp-config`, Wave 0; `headlamp` = Helm-Chart, Wave 1)

Das Plugin liegt als ConfigMap im Git und wird in den Pod unter `/headlamp/plugins/openshift-look` eingehängt. Ein eigenes Image oder eine Registry ist nicht nötig.

## Einspielen
```bash
cp -r ansible/roles/headlamp_render  <gitops-lab>/ansible/roles/
cp ansible/playbooks/headlamp.yml    <gitops-lab>/ansible/playbooks/
cd <gitops-lab>/ansible
ansible-playbook playbooks/headlamp.yml
```
Voraussetzung: `playbooks/sso.yml` lief schon (Git-Repos mit Remote und Zugangsdaten in `group_vars`). Die Rolle committet und pusht in 03_clusters und 04_argocd. `argocd-applicatons` findet `applications/headlamp.yaml` von selbst.

## Vorher prüfen: Chart-Version
In `defaults/main.yml` steht `hl_chart_version: 0.42.0`. Das ist eine existierende Version, aber vermutlich nicht die neueste.
```bash
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/ && helm repo update
helm search repo headlamp/headlamp --versions | head
```
Gewünschte Version in `hl_chart_version` eintragen (Rolle erneut ausführen) oder direkt in `04_argocd/applications/headlamp.yaml`.

## Von außen erreichbar machen
1. HAProxy auf dem KVM-Host: eine Zeile im Frontend `lab_https` ergänzen
   ```
   use_backend traefik_cka if { req.ssl_sni -i headlamp.gitops.lab }
   ```
   danach `sudo systemctl reload haproxy`
2. `/etc/hosts` auf den Clients (und auf dem KVM-Host): `headlamp.gitops.lab` auf dieselbe IP wie `keycloak.gitops.lab`.

## Anmelden (Token)
```bash
kubectl -n headlamp create token headlamp-lab-admin --duration=8h
```
Den Token auf `https://headlamp.gitops.lab` einfügen. Der Account hat `cluster-admin` (nur Lab). Weniger Rechte: `hl_admin_clusterrole: view`.

## Theme einschalten
In Headlamp: Einstellungen → Darstellung/Theme → „Console (OpenShift-Look)“ wählen. Die Auswahl gilt pro Browser.

## Prüfen, wenn das Theme nicht erscheint
```bash
kubectl -n headlamp get pods
kubectl -n headlamp exec deploy/headlamp -- ls -l /headlamp/plugins/openshift-look
kubectl -n headlamp logs deploy/headlamp | grep -i plugin
```
Erwartet: `main.js` und `package.json` im Ordner. Browser hart neu laden (Strg+Shift+R).

## Nicht getestet (ehrlich)
- Gerendert und per YAML-Parser geprüft, auch Git-Commit/Push gegen lokale Test-Remotes (idempotent). Den Helm-Chart und das Laden des Plugins im Pod konnte ich hier nicht ausführen (kein Zugriff auf das Chart-Repo, kein Cluster).
- Die Chart-Werte `config.pluginsDir`, `volumes`, `volumeMounts` stammen aus der Headlamp-Doku und Beispielen. Falls ArgoCD beim Sync meckert, hilft `helm show values headlamp/headlamp --version <v>`.
- Die Farben sind ein Entwurf; Feinabstimmung in `plugin-src/openshift-look/src/index.tsx`, dann `npm install && npm run build` und `dist/main.js` nach `ansible/roles/headlamp_render/files/headlamp-plugin/` kopieren.

## Nächster Schritt (Variante 3)
Keycloak-Login: Client `headlamp`, Group-Mapper, OIDC-Werte im Chart und API-Server-Flags auf cp-01 (mit Rollback).

## Update 0.1.2 (Rücknahme der Diagramm-Färbung)
Version 0.1.1 (Diagramme nach Status einfärben) löste in Headlamp "Error loading Cluster" aus und ist zurückgenommen.
0.1.2 enthält nur noch Theme und Logo (wie 0.1.0). Der Versuch liegt als
`plugin-src/openshift-look/experimental-charts.tsx.txt` und wird erst wieder eingebaut, wenn
die genaue Fehlermeldung aus der Browser-Konsole vorliegt.

Einspielen: `ansible-playbook playbooks/headlamp.yml -e hl_git_push=false`, dann in 03_clusters
und 04_argocd per Hand pushen, `headlamp-config` in ArgoCD syncen und
`kubectl -n headlamp rollout restart deploy/headlamp`, danach Strg+Shift+R.

## Update 0.1.3: Dialog-Buttons und Status-Farben der Diagramme (ohne React-Eingriff)
- Buttons in Dialogen (Ja/Nein): blau (#0066CC) mit weißer Schrift. Zusätzlich `secondary` im Theme auf #004D99.
- Runde Diagramme der Übersicht: CPU/Speicher unter 70 % grün, 70-89 % gelb, ab 90 % rot; Pods/Nodes 100 % grün,
  90-99 % gelb, darunter rot. Die Färbung läuft rein über DOM und CSS außerhalb von React
  (anders als der zurückgenommene Versuch 0.1.1) und fängt Fehler selbst ab.
- Einspielen wie gehabt: Playbook (`-e hl_git_push=false`), von Hand pushen, `headlamp-config` syncen,
  `kubectl -n headlamp rollout restart deploy/headlamp`, Strg+Shift+R.
- Prüfen: `kubectl -n headlamp exec deploy/headlamp -- wget -qO- http://localhost:4466/plugins/openshift-look/main.js | wc -c`
  muss ca. 3500 ausgeben.
- Wenn die Diagramme schwarz bleiben: im Browser Rechtsklick auf den Bogen > Untersuchen und das HTML des
  `<svg>` an Claude schicken (Konsole: `[openshift-look]`-Zeilen).
