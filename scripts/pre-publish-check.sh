#!/usr/bin/env bash
set -euo pipefail

print_header() {
  echo "=== Pre-publish checklist ==="
}

ok() {
  echo "[OK] $1"
}

fail() {
  echo "[ERROR] $1"
  exit 1
}

check_env_not_tracked() {
  if git ls-files --error-unmatch .env >/dev/null 2>&1; then
    fail ".env esta siendo trackeado por git."
  fi

  ok ".env no esta trackeado por git"
}

check_no_hardcoded_tokens() {
  if grep -R -E "gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}" src --include="*.ts" -l; then
    fail "Se encontraron posibles tokens hardcodeados en src/"
  fi

  ok "No hay tokens hardcodeados en src/"
}

check_no_console_log() {
  if grep -R "console\\.log" src --include="*.ts" -l; then
    fail "Se encontraron console.log en src/. Usar logger o console.error."
  fi

  ok "No hay console.log en src/"
}

run_build() {
  echo "Compilando..."
  npm run build >/dev/null
  ok "Build exitoso"
}

run_tests() {
  echo "Ejecutando tests..."
  npm test >/dev/null
  ok "Tests pasando"
}

main() {
  print_header
  check_env_not_tracked
  check_no_hardcoded_tokens
  check_no_console_log
  run_build
  run_tests
  echo "=== Todo ok. El proyecto esta listo para publicar. ==="
}

main "$@"
