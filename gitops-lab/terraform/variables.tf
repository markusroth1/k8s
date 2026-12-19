variable "pool_path" {
  description = "Verzeichnis auf dem Host, in dem der libvirt-Storage-Pool die qcow2-Disks ablegt"
  type        = string
  default     = "/var/lib/libvirt/images/gitops-lab"
}

variable "vm_image_url" {
  description = "Quelle des Basis-Images. Lokaler Pfad oder URL zum Ubuntu-Cloud-Image."
  type        = string
  default     = "https://cloud-images.ubuntu.com/releases/26.04/release/ubuntu-26.04-server-cloudimg-amd64.img"
}

variable "ssh_public_key" {
  description = "Pfad zum öffentlichen SSH-Key, der per cloud-init in alle VMs injiziert wird"
  type        = string
  default     = "~/.ssh/id_ed25519.pub"
}

variable "network_name" {
  description = "Name des libvirt-NAT-Netzwerks für das Lab"
  type        = string
  default     = "gitops-lab"
}

variable "network_cidr" {
  description = "Subnetz für das Lab-Netzwerk"
  type        = string
  default     = "192.168.100.0/24"
}

variable "network_gateway" {
  description = "Gateway-IP innerhalb des Lab-Netzwerks (wird vom libvirt-NAT-Router bereitgestellt)"
  type        = string
  default     = "192.168.100.1"
}

# Statische IP- und MAC-Zuordnung pro VM. Die IP wird NICHT per DHCP-Reservierung
# im libvirt-Netz vergeben, sondern direkt per cloud-init network-config in der
# VM gesetzt (robuster, unabhängig von dnsmasq-Eigenheiten des Providers).
variable "vms" {
  description = "Definition aller VMs des Labs"
  type = map(object({
    role      = string
    ip        = string
    mac       = string
    vcpu      = number
    memory_mb = number
    disk_gb   = number
  }))
  default = {
    "cp-01" = {
      role      = "controlplane"
      ip        = "192.168.100.10"
      mac       = "52:54:00:aa:bb:10"
      vcpu      = 2
      memory_mb = 4096
      disk_gb   = 30
    }
    "worker-01" = {
      role      = "worker"
      ip        = "192.168.100.11"
      mac       = "52:54:00:aa:bb:11"
      vcpu      = 2
      memory_mb = 4096
      disk_gb   = 30
    }
    "git-01" = {
      role      = "git"
      ip        = "192.168.100.12"
      mac       = "52:54:00:aa:bb:12"
      vcpu      = 1
      memory_mb = 2048
      disk_gb   = 20
    }
    "admin-01" = {
      role      = "git"
      ip        = "192.168.100.13"
      mac       = "52:54:00:aa:bb:13"
      vcpu      = 1
      memory_mb = 2048
      disk_gb   = 20
    }
  }
}

variable "domain" {
  description = "DNS-Domain des Labs. Einzige Quelle: libvirt-Netz, VM-FQDNs und Ansible (lab_domain) nutzen sie."
  type        = string
  default     = "gitops.lab"
}
