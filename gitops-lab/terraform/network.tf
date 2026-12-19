resource "libvirt_network" "gitops_lab" {
  name      = var.network_name
  mode      = "nat"
  domain    = "gitops.lab"
  addresses = [var.network_cidr]
  autostart = true

  # DHCP bewusst aus: alle IPs werden deterministisch per cloud-init
  # network-config (Match auf MAC-Adresse) in der jeweiligen VM gesetzt.
  # Das vermeidet die manuelle MAC->DHCP-Pflege im libvirt-Netz.
  dhcp {
    enabled = false
  }

  dns {
    enabled = true
  }
}
