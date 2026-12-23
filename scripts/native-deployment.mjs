// Deliberately does not deploy: GitHub Actions owns publication.
console.log(`ManaTuner is published by GitHub Actions, workflow "CI/CD Pipeline".
Push a validated commit to main: it is built and checked once, then those exact files go online.
Do not run a second CLI deployment.
Runs: https://github.com/gbordes77/manatuner/actions/workflows/ci.yml
Rollback: Instant Rollback in the Vercel dashboard, or revert the commit and push.
See docs/deployment/NATIVE-DEPLOYMENT.md.`)
