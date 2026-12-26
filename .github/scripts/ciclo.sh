#!/usr/bin/env bash
# Comprueba en GitHub la evidencia de una etapa del ciclo y la muestra en el resumen del pipeline.
#
# uso: ciclo.sh cambio | historia | desarrollo | calidad | revisor | lanzador | autorizacion
#               | publicacion | cierre | lanzamiento
#
# Las historias, los agentes y el PO dejan su evidencia en la plataforma, que la publica como estados del
# commit del PR. Falla si falta alguna: un cambio que no siguió el ciclo no se presenta como lanzado.
#
# shellcheck disable=SC2016  # Las expresiones entre comillas simples son de jq.
set -euo pipefail

: "${GITHUB_REPOSITORY:?}" "${GITHUB_SHA:?}" "${GITHUB_OUTPUT:?}" "${GITHUB_STEP_SUMMARY:?}"
SERVIDOR=${GITHUB_SERVER_URL:-https://github.com}
# El trabajo que busca el PR todavía no los tiene.
PR=${PR:-} COMMIT=${COMMIT:-}
ESPERA_MAXIMA=${ESPERA_MAXIMA:-900}
INTERVALO=${INTERVALO:-10}

leer() {
  gh api -H "X-GitHub-Api-Version: 2022-11-28" "repos/$GITHUB_REPOSITORY/$1"
}

mostrar() {
  printf '%s\n' "$1" | tee -a "$GITHUB_STEP_SUMMARY"
}

fallar() {
  mostrar "❌ $1"
  echo "::error::$1"
  exit 1
}

# El título de un PR lo escribe cualquiera: se le quita lo que GitHub interpretaría.
LIMPIO='gsub("[\\r\\n\\t]+"; " ") | gsub("[][<>|`*_\\\\@#]"; "")'

# estado, descripción y enlace de un aviso, uno por línea. Nada si aún no existe.
aviso() {
  leer "commits/$COMMIT/status?per_page=100" | jq -r --arg contexto "AIDLC / $1" \
    ".statuses[] | select(.context == \$contexto) | .state, (.description // \"\" | $LIMPIO), (.target_url // \"\")"
}

exigir_aviso() {
  local datos
  datos=$(aviso "$1")
  { read -r estado && read -r descripcion; } <<<"$datos" || fallar "$2: no hay constancia en la plataforma"
  [[ $estado == success ]] || fallar "$2: $descripcion"
  mostrar "✅ **$2** · $descripcion"
}

# Repite una comprobación hasta que responda algo. Si se acaba el tiempo devuelve 1, o 2 si GitHub no responde.
esperar() {
  local limite=$((SECONDS + ESPERA_MAXIMA)) respuesta sin_respuesta
  while :; do
    sin_respuesta=1
    respuesta=$("$@") || sin_respuesta=2
    [[ $sin_respuesta == 1 && -n $respuesta ]] && break
    ((SECONDS < limite)) || return "$sin_respuesta"
    sleep "$INTERVALO"
  done
  printf '%s' "$respuesta"
}

pr_fusionado() {
  leer "commits/$GITHUB_SHA/pulls" | jq -r --arg sha "$GITHUB_SHA" \
    'first(.[] | select(.merged_at != null and .merge_commit_sha == $sha)) | "\(.number) \(.head.sha)"'
}

cambio() {
  local hallado numero commit
  # GitHub tarda unos segundos en relacionar el commit con su PR.
  hallado=$(ESPERA_MAXIMA=${ESPERA_PR:-20} esperar pr_fusionado) || {
    [[ $? == 1 ]] || fallar "Cambio: GitHub no responde"
    mostrar "Este commit no viene de un pull request: no hay ciclo que mostrar."
    return
  }
  read -r numero commit <<<"$hallado"
  mostrar "Pull request [#$numero]($SERVIDOR/$GITHUB_REPOSITORY/pull/$numero)"
  printf 'pr=%s\ncommit=%s\n' "$numero" "$commit" >>"$GITHUB_OUTPUT"
}

desarrollo() {
  local detalle
  detalle=$(leer "pulls/$PR" | jq -r \
    '"\(.commits) commits, \(.changed_files) archivos, +\(.additions) −\(.deletions)"')
  mostrar "✅ **Desarrollo** · [PR #$PR]($SERVIDOR/$GITHUB_REPOSITORY/pull/$PR): $detalle"
}

calidad() {
  local pruebas
  pruebas=$(leer "commits/$COMMIT/check-runs?per_page=100")
  jq -e '.total_count == (.check_runs | length) and any(.check_runs[]; .conclusion == "success") and
    all(.check_runs[]; .status == "completed" and (.conclusion | IN("success", "neutral", "skipped")))' \
    <<<"$pruebas" >/dev/null || fallar "Pruebas: el commit revisado no las pasó todas"
  mostrar "✅ **Pruebas** · $(jq -r '[.check_runs[] | select(.conclusion == "success")] | length' <<<"$pruebas") correctas en el commit revisado"
}

# Vercel avisa con un estado del commit fusionado: "Vercel" o "Vercel – <proyecto>". No siempre crea un
# despliegue en GitHub, así que no se usa como evidencia. Nada mientras alguno siga en marcha.
despliegue() {
  leer "commits/$GITHUB_SHA/status?per_page=100" | jq -r \
    '[.statuses[] | select(.context == "Vercel" or (.context | startswith("Vercel – ")))]
    | if length == 0 then empty
      elif any(.[]; .state | IN("failure", "error")) then "failure -"
      elif all(.[]; .state == "success") then "success \(.[0].target_url)"
      else empty end'
}

publicacion() {
  local resultado estado enlace
  resultado=$(esperar despliegue) || fallar "Publicación: Vercel no ha publicado este commit a tiempo"
  read -r estado enlace <<<"$resultado"
  [[ $estado == success && $enlace == https://* ]] || fallar "Publicación: el despliegue de Vercel falló"
  mostrar "✅ **Publicación** · [despliegue en Vercel]($enlace)"
  echo "enlace=$enlace" >>"$GITHUB_OUTPUT"
}

cierre_correcto() {
  local datos
  datos=$(aviso "5 Cierre") || return
  if [[ $datos == success$'\n'* ]]; then printf '%s' "$datos"; fi
}

cierre() {
  local datos estado descripcion enlace=
  datos=$(esperar cierre_correcto) || fallar "Cierre: la plataforma no ha cerrado la historia a tiempo"
  { read -r estado && read -r descripcion && read -r enlace; } <<<"$datos" || true
  mostrar "✅ **Cierre** · $descripcion ($estado)"
  if [[ $enlace == https://* ]]; then echo "enlace=$enlace" >>"$GITHUB_OUTPUT"; fi
}

descripcion() {
  aviso "$1" | sed -n 2p
}

lanzamiento() {
  local etiqueta="lanzamiento-$PR" titulo notas
  [[ ${ENLACE:-} == https://* ]] || fallar "Lanzamiento: falta el enlace publicado"
  titulo=$(leer "pulls/$PR" | jq -r ".title | $LIMPIO")
  notas=$(mktemp)
  cat >"$notas" <<NOTAS
## 🚀 [$ENLACE]($ENLACE)

| Paso | Quién | Evidencia |
|---|---|---|
| Historia | 👤 Persona, con la plataforma en su IDE | $(descripcion "1 Historia") |
| Desarrollo | 👤 Persona, con la plataforma en su IDE | [PR #$PR]($SERVIDOR/$GITHUB_REPOSITORY/pull/$PR) |
| Pruebas | ⚙️ GitHub Actions | [Comprobaciones]($SERVIDOR/$GITHUB_REPOSITORY/pull/$PR/checks) |
| Revisión | 🤖 Agente Revisor | $(descripcion "2 Revisor") |
| Preparación | 🤖 Agente Lanzador | $(descripcion "3 Lanzador") |
| Autorización | 👤 PO | $(descripcion "4 Autorización") |
| Publicación | ⚙️ Vercel | [Web publicada]($ENLACE) |
| Cierre | 🤖 Agente Lanzador | $(descripcion "5 Cierre") |

[Ver el pipeline]($SERVIDOR/$GITHUB_REPOSITORY/actions/runs/${GITHUB_RUN_ID:-})
NOTAS
  # Volver a ejecutar el pipeline actualiza el lanzamiento, no crea otro.
  if gh release view "$etiqueta" --repo "$GITHUB_REPOSITORY" >/dev/null 2>&1; then
    gh release edit "$etiqueta" --repo "$GITHUB_REPOSITORY" --title "$titulo" --notes-file "$notas"
  else
    gh release create "$etiqueta" --repo "$GITHUB_REPOSITORY" --target "$GITHUB_SHA" \
      --title "$titulo" --notes-file "$notas"
  fi
  cat "$notas" >>"$GITHUB_STEP_SUMMARY"
  echo "enlace=$ENLACE" >>"$GITHUB_OUTPUT"
}

case ${1:-} in
historia) exigir_aviso "1 Historia" "Historia" ;;
revisor) exigir_aviso "2 Revisor" "Agente Revisor" ;;
lanzador) exigir_aviso "3 Lanzador" "Agente Lanzador" ;;
autorizacion) exigir_aviso "4 Autorización" "Autorización del PO" ;;
cambio | desarrollo | calidad | publicacion | cierre | lanzamiento) "$1" ;;
*)
  echo "etapa desconocida: ${1:-}" >&2
  exit 2
  ;;
esac
