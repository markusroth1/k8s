version: 2
ethernets:
  eth0:
    match:
      macaddress: "${mac_address}"
    set-name: eth0
    dhcp4: false
    addresses:
      - ${ip_address}/24
    gateway4: ${gateway}
    nameservers:
      addresses: [1.1.1.1, 8.8.8.8]
