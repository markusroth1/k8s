# KI-Demo im GitOps-Lab (Ollama + Open WebUI, optional NVIDIA GPU Operator)

Neue Rolle `ai_render` und Playbook `playbooks/ai.yml`. Sie arbeiten wie `headlamp_render`:
Das Playbook rendert Manifeste in die Git-Ordner, du pushst, ArgoCD installiert.

## Was installiert wird

| Application | Inhalt | Namespace |
|---|---|---|
| `ai-config` (Wave 0) | Zertifikat und Traefik-IngressRoute für `ai.<lab_domain>` | `ai` |
| `ollama` (Wave 1) | Modell-Server, lädt beim Start das Modell `llama3.2:1b` | `ai` |
| `open-webui` (Wave 2) | Chat-Oberfläche, spricht intern mit `ollama:11434` | `ai` |
| `gpu-operator` (nur mit `ai_gpu_enabled`) | NVIDIA GPU Operator | `gpu-operator` |

Ollama hat absichtlich keine Route nach außen. Nur Open WebUI erreicht die API.

## 1. Schalter setzen (`group_vars/all.yaml`)

```yaml
ai_enabled: true        # KI-Demo an
ai_gpu_enabled: false   # nur true, wenn eine NVIDIA-GPU in die Worker-VM durchgereicht ist
```

Optional: `ai_model` (z. B. `qwen2.5:1.5b`), `ai_ollama_resources`, `ai_storage_class`.

## 2. Chart-Versionen prüfen (vorher!)

Die Versionen in `defaults/main.yml` stammen aus Recherche, nicht aus einem Test im Cluster:

```bash
helm repo add otwld https://helm.otwld.com/
helm repo add open-webui https://helm.openwebui.com/
helm repo add nvidia https://helm.ngc.nvidia.com/nvidia      # nur für die GPU-Option
helm repo update
helm search repo otwld/ollama --versions | head -3
helm search repo open-webui/open-webui --versions | head -3
helm search repo nvidia/gpu-operator --versions | head -3
```
Abweichende Versionen in `ai_ollama_chart_version`, `ai_webui_chart_version`, `ai_gpu_chart_version` eintragen.
Für Open WebUI nennt die Doku auch das Repo `https://open-webui.github.io/helm-charts`; beide hosten dieselben Charts.

## 3. Rendern, pushen, synchronisieren

```bash
cd ansible
ansible-playbook playbooks/ai.yml -e ai_git_push=false
# danach in 03_clusters und 04_argocd: git push origin HEAD:main  (wie bei Headlamp)
```
`argocd-applicatons` findet `applications/ai.yaml` selbst. Dauer: Ollama lädt beim ersten Start das Modell
(ca. 1,3 GB), die VMs brauchen dafür Internetzugang zu `registry.ollama.ai`.

## 4. Erreichbarkeit

- `/etc/hosts` auf dem Notebook: `ai.gitops.lab` auf dieselbe IP wie `keycloak.gitops.lab`.
- HAProxy (SNI-Routing): `use_backend traefik_cka if { req.ssl_sni -i ai.gitops.lab }`.
- Aufruf: `https://ai.gitops.lab`. Der erste Benutzer, der sich registriert, wird Administrator.

## 5. Prüfen

```bash
kubectl -n ai get pods,pvc,svc
kubectl -n ai logs deploy/ollama --tail=20
kubectl -n ai exec deploy/ollama -- ollama list
kubectl -n ai exec deploy/open-webui -- env | grep -i ollama
```
Der Service-Port von Open WebUI steht in `ai_webui_svc_port` (Standard 80). Weicht `kubectl -n ai get svc open-webui` ab, anpassen.
Zeigt Open WebUI kein Modell, unter Admin-Einstellungen > Verbindungen die Ollama-URL prüfen:
`http://ollama.ai.svc.cluster.local:11434`.

## Ressourcen

Ohne GPU läuft das Modell auf der CPU: mit `llama3.2:1b` etwa 2 GB RAM und mäßige Geschwindigkeit,
für eine Demo reicht das. Plane für die Worker-VM mindestens 6 GB RAM ein, `llama3.2:3b` eher 8 GB.
Das Modell bleibt 30 Minuten im Speicher (`ai_model_keep_alive`), die erste Antwort nach einer Pause ist langsamer.

## Abschalten

`ai_enabled: false` setzen und das Playbook erneut ausführen. Es entfernt die Dateien, nach dem Push löscht ArgoCD die Apps
samt Workloads (Finalizer). Die PVCs mit dem Modell werden mit entfernt; ein neuer Start lädt das Modell neu.

## GPU-Option (nur mit echter NVIDIA-GPU)

Das Notebook im Lab hat laut deiner Angabe keine. Die Option ist vorbereitet, aber nicht getestet:

1. Die GPU per VFIO an den Worker durchreichen (IOMMU im BIOS und Kernel, GPU an `vfio-pci` binden, in OpenTofu als PCI-Hostdev an die VM hängen).
2. `ai_gpu_enabled: true`, Playbook ausführen, pushen.
3. Der Operator installiert Treiber und Container Toolkit im Cluster. Prüfen mit `kubectl describe node worker-01 | grep nvidia.com/gpu`.
4. Ollama fordert dann `nvidia.com/gpu: 1` an und nutzt die GPU.

Bei nur einer GPU im Notebook, die auch den Desktop darstellt, ist Passthrough in der Praxis schwierig.

## Was ich getestet habe und was nicht

Getestet: Playbook gegen lokale Git-Remotes (Rendern, zweiter Lauf ohne Änderung, GPU an/aus, Abschalten, Prüfung des leeren Passworts), YAML-Syntax aller Manifeste.
Nicht getestet: die Helm-Charts selbst und die Wertenamen (kein Zugriff auf die Chart-Repos aus der Sandbox). Die Schlüssel stammen aus den READMEs von Ollama- und Open-WebUI-Chart.
Bei einem Sync-Fehler in ArgoCD zuerst die Ausgabe von `helm show values <chart>` mit den Werten in `ai.yaml` vergleichen.
