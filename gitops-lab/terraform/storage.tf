resource "libvirt_pool" "gitops_lab" {
  name = "gitops-lab"
  type = "dir"

  target {
    path = var.pool_path
  }
}

resource "libvirt_volume" "base_image" {
  name   = "ubuntu-2604-base.qcow2"
  pool   = libvirt_pool.gitops_lab.name
  source = var.vm_image_url
  format = "qcow2"
}
