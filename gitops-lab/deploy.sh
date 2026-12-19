#!/usr/bin/env bash

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "========================================"
echo " OpenTofu"
echo "========================================"

cd "${PROJECT_ROOT}/terraform"

tofu plan -out=tfplan

echo
read -r -p "OpenTofu Apply ausführen? [y/N] " answer

if [[ "${answer}" =~ ^[Yy]$ ]]; then
    tofu apply -auto-approve tfplan
else
    echo "Deployment abgebrochen."
    exit 0
fi

echo
echo "========================================"
echo " Ansible"
echo "========================================"

cd "${PROJECT_ROOT}/ansible"

ansible-playbook \
    -i inventory/hosts.ini \
    playbooks/site.yml

echo
echo "========================================"
echo " Deployment erfolgreich abgeschlossen"
echo "========================================"