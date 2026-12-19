resource "libvirt_volume" "disk" {
  for_each       = var.vms
  name           = "${each.key}.qcow2"
  pool           = libvirt_pool.gitops_lab.name
  base_volume_id = libvirt_volume.base_image.id
  size           = each.value.disk_gb * 1024 * 1024 * 1024
}

resource "libvirt_cloudinit_disk" "init" {
  for_each = var.vms
  name     = "${each.key}-cloudinit.iso"
  pool     = libvirt_pool.gitops_lab.name

  user_data = templatefile("${path.module}/cloud-init/user-data.yaml.tpl", {
    hostname   = each.key
    domain     = var.domain
    ssh_pubkey = trimspace(file(var.ssh_public_key))
  })

  network_config = templatefile("${path.module}/cloud-init/network-config.yaml.tpl", {
    ip_address  = each.value.ip
    gateway     = var.network_gateway
    mac_address = each.value.mac
  })
}

resource "libvirt_domain" "vm" {
  for_each = var.vms

  name   = each.key
  memory = each.value.memory_mb
  vcpu   = each.value.vcpu

  cloudinit = libvirt_cloudinit_disk.init[each.key].id

  network_interface {
    network_id = libvirt_network.gitops_lab.id
    mac        = each.value.mac
  }

  disk {
    volume_id = libvirt_volume.disk[each.key].id
  }

  console {
    type        = "pty"
    target_type = "serial"
    target_port = "0"
  }

  graphics {
    type        = "spice"
    listen_type = "address"
    autoport    = true
  }

  # Reicht qemu-guest-agent-Infos (z.B. IPs) an Terraform zurueck
  qemu_agent = true
}
