#cloud-config
hostname: ${hostname}
fqdn: ${hostname}.gitops.lab
manage_etc_hosts: true

users:
  - name: ansible
    groups: [sudo]
    shell: /bin/bash
    sudo: "ALL=(ALL) NOPASSWD:ALL"
    lock_passwd: true
    ssh_authorized_keys:
      - ${ssh_pubkey}

package_update: true
package_upgrade: false

packages:
  - qemu-guest-agent
  - curl
  - gnupg

runcmd:
  - systemctl enable --now qemu-guest-agent
