# Loder — production deployment

## Pipeline

Push to master → unit/HTTP tests → Docker/WebSocket checks → headless browser smoke → publish the **same tested image** to GHCR → deploy by digest via SSH → health check/rollback. Test and pull requests run checks without publishing or deploying. Production deployment is disabled until explicitly enabled. Manual workflow runs can redeploy the current master.

## One-time VPS setup (Ubuntu, amd64)

Use an administrator session, not the deployment key. Docker Engine and Compose v2, curl, OpenSSH and flock must be installed. Verify the existing reverse proxy, architecture and free port first. No existing services or firewall rules are modified. Game data is in memory: a restart interrupts active sessions.

From a trusted checkout of master, install these files as root:

```bash
sudo install -d -m 0750 /opt/loder
sudo install -m 0640 deploy/compose.prod.yml /opt/loder/compose.yml
sudo install -m 0755 deploy/deploy.sh /usr/local/sbin/loder-deploy
```

Default port 3001 (loopback only). If occupied, choose a free port and write it to /opt/loder/port as root. Verify the selected port with ss. Existing reverse proxy must point to the chosen loopback port.

Create a dedicated unprivileged SSH account (e.g. loder-deploy), with a usable shell and password login disabled. Generate a dedicated Ed25519 SSH key on your trusted machine. Install only the public key in that user's authorized_keys with the options:

```text
restrict,command="sudo -n /usr/local/sbin/loder-deploy" ssh-ed25519 YOUR_PUBLIC_KEY
```

Use visudo to add a dedicated sudoers file:
```text
loder-deploy ALL=(root) NOPASSWD: /usr/local/sbin/loder-deploy ""
```

Do not grant the account Docker group membership or generic sudo. Keep /opt/loder and the installed script root-owned. The key can deploy arbitrary published digests in the fixed Loder registry namespace; protect the GitHub production environment.

## GHCR and GitHub settings

The first successful master workflow publishes ghcr.io/maxcraftsman/loder. Set the package public if intended (the source repository is public); otherwise configure a read:packages credential for root on the VPS via docker login --password-stdin. Do not share credentials in chat. Verify the GHCR package access settings.

Create GitHub environment production and restrict its deployment branches to master. Add environment secrets:
- VPS_HOST: VPS address or DNS name.
- VPS_USER: dedicated account.
- VPS_SSH_KEY: dedicated private deploy key.
- VPS_KNOWN_HOSTS: verified SSH server host key (obtain via administrator console; check its fingerprint, do not blindly trust ssh-keyscan).

Repository variable DEPLOY_ENABLED must be true to enable CD. Optional production environment variable VPS_PORT defaults to 22. Run the release workflow manually on master for first deployment.

## Existing reverse proxy

Configure an isolated HTTPS virtual host for the selected game domain. Point it at http://127.0.0.1:3001 (or configured port). Enable HTTP/1.1 WebSocket upgrade forwarding (Upgrade and Connection headers); set an appropriate idle timeout. Use your existing certificate workflow. Do not replace the host's main Nginx config or bind another service to ports 80/443.

Validate the public HTTPS URL and WSS /ws endpoint after initial deployment. On failed container or local HTTP health, the script restores the previous deployment. Administrator can manually restore a prior known-good digest by piping it to sudo /usr/local/sbin/loder-deploy.

Server install, SSH keys, registry visibility and reverse proxy are one-time operator actions; no secrets are stored in Git.
