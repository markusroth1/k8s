# ArgoCD Bootstrap: App-of-Apps gegen Forgejo

Diese Schritte sind bewusst NICHT Teil des Ansible-Playbooks, weil Forgejo
beim ersten Aufruf eine interaktive Admin-Ersteinrichtung verlangt.

## 1. Forgejo einrichten (einmalig, per Browser)

1. `http://192.168.100.12:3000` öffnen
2. Admin-Account anlegen (erster registrierter User wird Admin)
3. Neues Repository anlegen, z. B. `gitops-lab`
   - **Public** lassen -> ArgoCD kann dann ohne hinterlegte Zugangsdaten
     per HTTP pullen. Für ein privates Repo bräuchtest du zusätzlich
     `argocd repo add ... --username ... --password ...` mit einem
     Forgejo-Access-Token; für den Einstieg ist public deutlich einfacher.

## 2. Inhalt dieses Ordners pushen

```bash
cd gitops-repo-seed
git init -b main
git add .
git remote add origin http://192.168.100.12:3000/<USER>/gitops-lab.git
git commit -m "Initial GitOps-Bootstrap: App-of-Apps + Demo-App"
git push -u origin main
```

## 3. Platzhalter anpassen

In `root-app.yaml` und `clusters/lab/argocd-apps/demo-nginx.yaml` jeweils
`<USER>` durch deinen Forgejo-Benutzernamen ersetzen (`repoURL`). Danach
erneut committen und pushen.

## 4. Root-Application einmalig einspielen

Das ist der einzige manuelle `kubectl apply` in der ganzen Kette – danach
übernimmt ArgoCD sich selbst (App-of-Apps verwaltet auch `demo-nginx.yaml`
aus dem Repo, du fasst `kubectl apply` für Applications danach nicht mehr an):

```bash
ssh ansible@192.168.100.10
kubectl apply -f - <<'EOF'
# Inhalt von root-app.yaml einfuegen, oder Datei vorher hochladen/scp'en
EOF
```

Praktischer: `root-app.yaml` einfach per `scp` auf die Control-Plane kopieren:

```bash
scp root-app.yaml ansible@192.168.100.10:/tmp/root-app.yaml
ssh ansible@192.168.100.10 kubectl apply -f /tmp/root-app.yaml
```

## 5. Sync beobachten

- UI: Adresse/Port stehen in der Ansible-Ausgabe der `argocd`-Rolle
  (`ArgoCD-UI: https://<control-plane-ip>:<nodePort>`), Login mit
  `admin` + dem ausgegebenen Passwort
- CLI: `argocd app list`, `argocd app get root`, `argocd app get demo-nginx`
- `kubectl -n demo get pods` sollte nach kurzer Zeit 2 laufende
  `demo-nginx`-Pods zeigen, ganz ohne dass du sie manuell deployed hast

## Was du hier siehst (fürs Verständnis)

- `root-app.yaml` ist die **einzige** Application, die du je manuell anfasst
- Sie zeigt auf `clusters/lab/argocd-apps/` und synct **alles**, was dort an
  `Application`-Manifesten liegt (App-of-Apps-Pattern)
- `demo-nginx.yaml` ist so eine Kind-Application, sie zeigt wiederum auf
  `apps/demo-nginx/` mit den eigentlichen Kubernetes-Manifesten
- Neue Apps hinzufügen = neue Datei unter `clusters/lab/argocd-apps/` +
  passender Ordner unter `apps/` + `git push` – kein `kubectl apply` mehr nötig
