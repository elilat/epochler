# Security Policy

## Reporting Vulnerabilities

If you discover a security vulnerability in Epochler, please report it responsibly:

- **Do not** open a public GitHub issue.
- Email the maintainer directly, or use GitHub's [Security Advisories](https://docs.github.com/en/code-security/security-advisories) feature to report privately.

We will acknowledge receipt within 48 hours and aim to provide a fix or mitigation plan within 7 days.

## Security Model

Epochler executes LLM-generated Python code in subprocesses. Users should understand the following:

### Subprocess Isolation

- Each experiment run executes in a separate Python subprocess.
- Environment variables are scrubbed before execution. API keys and secrets from the parent process are not passed to training scripts.
- Experiments run inside per-run isolated virtual environments with persisted dependency locks.

### Script Safety Validation

- Generated scripts pass through `validate_script_safety`, which checks for dangerous patterns before execution.
- This is a defense-in-depth measure, not a hard security boundary. It catches common dangerous patterns but cannot guarantee safety against all possible malicious code.

### What This Does NOT Protect Against

- Epochler does **not** use OS-level sandboxing (containers, seccomp, etc.) for individual training runs by default. A sufficiently crafted script could access the host filesystem within the workspace.
- The `WORKSPACE_ROOT` setting restricts where experiments write files, but it is not a security sandbox.
- If running untrusted workloads, consider running Epochler itself inside a container with restricted permissions.

### Recommendations

- Always run Epochler in a controlled environment (e.g., a dedicated VM or container).
- Set `WORKSPACE_ROOT` to a directory that does not contain sensitive data.
- Review generated training scripts before approving autonomous runs on sensitive infrastructure.
