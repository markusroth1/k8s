output "vm_ips" {
  description = "Statische IPs aller Lab-VMs"
  value       = { for k, v in var.vms : k => v.ip }
}

# Erzeugt ../ansible/inventory/hosts.ini automatisch aus den Terraform-Variablen,
# damit IP-Adressen nur an einer Stelle (variables.tf) gepflegt werden muessen.
resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory/hosts.ini"
  content  = <<-EOT
    [controlplane]
    %{for k, v in var.vms~}
    %{if v.role == "controlplane"~}
    ${k} ansible_host=${v.ip}
    %{endif~}
    %{endfor~}

    [workers]
    %{for k, v in var.vms~}
    %{if v.role == "worker"~}
    ${k} ansible_host=${v.ip}
    %{endif~}
    %{endfor~}

    [git]
    %{for k, v in var.vms~}
    %{if v.role == "git"~}
    ${k} ansible_host=${v.ip}
    %{endif~}
    %{endfor~}

    [k8s_cluster:children]
    controlplane
    workers

    [all:vars]
    ansible_user=ansible
    ansible_ssh_common_args='-o StrictHostKeyChecking=accept-new'
    lab_domain=${var.domain}
  EOT
}
