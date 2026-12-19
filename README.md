# Kubernetes Engineering & Automation

**Infrastructure Automation · Kubernetes · GitOps · Platform Engineering**

Dieses Repository bündelt meine Projekte, Entwicklungen und technischen Experimente rund um Kubernetes, Container-Plattformen und Infrastructure Automation.

Der Schwerpunkt liegt auf der automatisierten Bereitstellung, Konfiguration und dem Betrieb von Kubernetes-Infrastrukturen sowie der Integration moderner GitOps- und DevOps-Praktiken.

Ziel ist der Aufbau reproduzierbarer, automatisierter und wartbarer Plattformen – von der Infrastruktur über das Kubernetes-Cluster bis hin zu den darauf betriebenen Anwendungen.

---

## Projektübersicht

### GitOps Lab

**Automated Kubernetes Lab Deployment**

Das GitOps Lab dient als Entwicklungs- und Testumgebung für die automatisierte Bereitstellung und den Betrieb einer Kubernetes-Plattform.

Schwerpunkte:

- Infrastructure as Code mit OpenTofu
- Konfigurationsmanagement und Automatisierung mit Ansible
- Automatisierte Bereitstellung von virtuellen Maschinen
- Kubernetes-Cluster-Provisionierung
- GitOps-basierte Applikationsbereitstellung
- Integration von CI/CD-Workflows
- Evaluation und Integration von Kubernetes-Plattformkomponenten

**Technologie-Stack:**

| Bereich | Technologien |
|---|---|
| Infrastructure as Code | OpenTofu |
| Configuration Management | Ansible |
| Virtualisierung | KVM / Libvirt |
| Container Orchestration | Kubernetes |
| GitOps | Argo CD |
| Source Code Management | Git / GitHub |
| Linux | Fedora / Linux |

Projektverzeichnis: [`gitops-lab/`](./gitops-lab/)

---

## Architektur und Automatisierungsansatz

Die Projekte folgen einem modularen Automatisierungsansatz.

Die Infrastruktur wird deklarativ beschrieben und möglichst reproduzierbar bereitgestellt. Die anschließende Konfiguration und Installation der Plattformkomponenten erfolgt automatisiert.

Grundsätzlich werden folgende Ebenen betrachtet:

1. **Infrastructure Layer** – Bereitstellung der erforderlichen Infrastruktur und virtuellen Maschinen.
2. **Configuration Layer** – Betriebssystemkonfiguration und Installation der benötigten Komponenten.
3. **Kubernetes Layer** – Bereitstellung und Konfiguration der Kubernetes-Cluster.
4. **Platform Layer** – Integration von Plattformdiensten und Infrastrukturkomponenten.
5. **GitOps Layer** – Deklarative Verwaltung und Bereitstellung von Anwendungen und Konfigurationen.

Die Automatisierung soll modular, nachvollziehbar und wiederverwendbar aufgebaut werden.

---

## Repository-Struktur

```text
k8s/
│
├── gitops-lab/
│   ├── opentofu/       # Infrastructure as Code
│   ├── ansible/        # Configuration Management
│   ├── docs/           # Technische Dokumentation
│   └── scripts/        # Automatisierungsskripte
│
├── README.md
└── .gitignore
```

Die Verzeichnisstruktur wird mit der Weiterentwicklung der Projekte erweitert.

---

## Entwicklungsprinzipien

Bei der Entwicklung stehen folgende Prinzipien im Vordergrund:

- **Automation First:** Wiederkehrende Aufgaben werden automatisiert.
- **Infrastructure as Code:** Infrastruktur wird versioniert und deklarativ beschrieben.
- **GitOps:** Git dient als zentrale Quelle für deklarative Konfigurationen.
- **Modularity:** Komponenten und Automatisierungsschritte werden modular aufgebaut.
- **Reproducibility:** Umgebungen sollen reproduzierbar bereitgestellt werden können.
- **Documentation:** Architektur, Konfiguration und Betriebsabläufe werden dokumentiert.
- **Security:** Zugangsdaten und sensible Konfigurationen werden getrennt vom Quellcode verwaltet.

---

## Projektstatus

Die Projekte befinden sich in aktiver Entwicklung.

Neue Komponenten, Automatisierungsverfahren und Plattformintegrationen werden schrittweise ergänzt und in der Lab-Umgebung erprobt.

---

## Author

**Markus Roth**

Kubernetes · OpenShift · Platform Engineering · Infrastructure Automation · GitOps

GitHub: [@markusroth1](https://github.com/markusroth1)

---

*This repository is a technical engineering workspace for Kubernetes platform development, infrastructure automation and GitOps experiments.*