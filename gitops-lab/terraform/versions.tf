terraform {
  required_version = ">= 1.6.0"

  required_providers {
    libvirt = {
      source = "dmacvicar/libvirt"
      # WICHTIG: ab v0.9.0 wurde der Provider komplett neu geschrieben
      # (anderes, objektbasiertes HCL-Schema). Diese Konfiguration ist
      # für das klassische Schema (<= 0.8.x) geschrieben, daher strikt
      # mit drei Versionsstellen pinnen (sonst matcht "~> 0.8" auch 0.9.x).
      version = "~> 0.8.0"
    }
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

provider "libvirt" {
  # Lokaler libvirt-Daemon auf diesem Fedora-44-Notebook.
  # Für Remote-Hosts: "qemu+ssh://user@host/system"
  uri = "qemu:///system"
}
