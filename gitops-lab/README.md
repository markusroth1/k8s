# GitOps-Lab: OpenTofu + Ansible

Grundgerüst für ein lokales Lab auf Fedora 44 (libvirt/KVM):

- **1 Control-Plane-Node** + **1 Worker-Node** (kubeadm, Cilium als CNI)
- **1 Forgejo-Node** als selbstgehosteter Git-Server
- Provisionierung per **OpenTofu** (libvirt-Provider), Konfiguration per **Ansible**

Nächster Schritt danach (nicht Teil dieses Grundgerüsts): ArgoCD per Helm
installieren und per App-of-Apps aus dem Forgejo-Repo bootstrappen.

## Voraussetzungen auf dem Fedora-44-Host

```bash
sudo dnf install -y libvirt libvirt-daemon-kvm qemu-kvm virt-install ansible
sudo systemctl enable --now libvirtd
sudo usermod -aG libvirt $USER   # neu einloggen danach

# OpenTofu installieren, z.B. per offiziellem Installer-Skript:
curl -fsSL https://get.opentofu.org/install-opentofu.sh -o install-opentofu.sh
chmod +x install-opentofu.sh
./install-opentofu.sh --install-method standalone
```

Community-Rollen/Collections für Ansible:

```bash
ansible-galaxy collection install community.general ansible.posix
```

Eigenes SSH-Keypaar muss existieren (Default-Pfad `~/.ssh/id_ed25519.pub`,
sonst `variables.tf` anpassen):

```bash
ssh-keygen -t ed25519 -C "gitops-lab"
```

## 1. Infrastruktur mit OpenTofu bereitstellen

```bash
cd terraform
tofu init
tofu plan
tofu apply
```

Das legt an:
- Storage-Pool `gitops-lab` unter `/var/lib/libvirt/images/gitops-lab`
- Isoliertes NAT-Netz `gitops-lab` (192.168.100.0/24, DHCP aus)
- 3 VMs mit statischer IP (per cloud-init, nicht per DHCP-Reservierung):
  - `cp-01` – 192.168.100.10 (Control-Plane)
  - `worker-01` – 192.168.100.11 (Worker)
  - `git-01` – 192.168.100.12 (Forgejo)
- `../ansible/inventory/hosts.ini` wird automatisch generiert

VM-Größen, Image-URL und IP-Schema stehen zentral in `terraform/variables.tf`.

Warte nach `tofu apply` ca. 1–2 Minuten, bis cloud-init in allen VMs
durchgelaufen ist, bevor du mit Ansible startest. Prüfen per:

```bash
ssh ansible@192.168.100.10
```

## 2. Konfiguration mit Ansible

```bash
cd ../ansible
ansible-playbook playbooks/site.yml
```

Das Playbook läuft in vier Phasen (siehe `playbooks/site.yml`):

1. **common** (alle K8s-Nodes): Swap aus, Kernel-Module/sysctl, containerd,
   kubelet/kubeadm/kubectl aus dem offiziellen `pkgs.k8s.io`-Repo
2. **controlplane**: `kubeadm init`, kubeconfig für den `ansible`-User,
   Cilium-CLI + `cilium install`, generiert den Join-Command als Ansible-Fact
3. **worker**: `kubeadm join` mit dem von der Control-Plane bereitgestellten
   Join-Command (idempotent, läuft nur wenn Node noch nicht Mitglied ist)
4. **forgejo**: Binary-Installation (kein Docker nötig), SQLite-Backend,
   systemd-Unit, erreichbar unter `http://192.168.100.12:3000`
5. **argocd**: Helm-Installation (offizielles apt-Repo), ArgoCD per
   Helm-Chart (`argo/argo-cd`) in den Namespace `argocd`, `argocd`-CLI,
   UI per NodePort erreichbar. Adresse + initiales Admin-Passwort werden
   am Ende des Playbook-Laufs ausgegeben.

Danach:

```bash
ssh ansible@192.168.100.10
kubectl get nodes
```

## 3. ArgoCD bootstrappen (App-of-Apps gegen Forgejo)

Siehe `gitops-repo-seed/README.md` – dort liegt ein fertiges Mini-Repo
(Root-Application + eine Demo-App), das du in dein neues Forgejo-Repo
pushst, um den ersten echten GitOps-Sync zu sehen.

## Bekannte Anpassungspunkte

- **k8s-Version**: `ansible/inventory/group_vars/all.yml` (`k8s_apt_series`,
  `k8s_package_version`) – aktuell auf die stabile 1.36-Reihe gesetzt.
- **Forgejo-Version**: `ansible/inventory/group_vars/all.yml`
  (`forgejo_version`) – vor Gebrauch gegen
  https://codeberg.org/forgejo/forgejo/releases prüfen.
- **Forgejo-Ersteinrichtung**: Beim ersten Aufruf der Web-UI legst du den
  Admin-Account interaktiv an (`INSTALL_LOCK = true` überspringt nur den
  Installer-Wizard für die App-Konfiguration selbst, nicht die Kontoerstellung).
- **Forgejo-SSH**: Aktuell nur HTTP(S) aktiv (Port 3000), Forgejos eigener
  SSH-Server ist deaktiviert (`START_SSH_SERVER = false`), da Port 22 vom
  System-sshd belegt ist. Für Git-over-SSH später entweder Forgejo auf
  einen separaten SSH-Port legen oder System-sshd + Forgejos
  `SSH_CREATE_AUTHORIZED_KEYS_FILE`-Integration konfigurieren. Für den
  ArgoCD-Start reicht HTTP völlig aus.
- **Reset**: `tofu destroy` im `terraform/`-Verzeichnis räumt VMs, Netz und
  Pool komplett wieder ab.

## Nicht enthalten (nächste Schritte)

- Ingress-Controller für ArgoCD-UI-Zugriff ohne NodePort/Port-Forward
- Secrets-Management fürs GitOps-Repo (SOPS+age oder Sealed Secrets)
- Zugangsdaten für private Forgejo-Repos (`argocd repo add` mit Token)
