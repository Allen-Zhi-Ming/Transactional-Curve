# Security Policy

## Scope

This repository contains a small local editing-state library. It does not provide network services, authentication, persistence, or cryptographic source verification.

## Reporting

Do not publish secrets, private project files, or exploit details in public issues. Until a dedicated private reporting channel is configured, contact the repository owner through GitHub's private contact options.

## Security boundaries

The source fingerprint is an opaque caller-provided token. It is not a cryptographic proof, access control, or concurrency lock. Host applications must validate current source state and enforce their own authorization and persistence rules.
