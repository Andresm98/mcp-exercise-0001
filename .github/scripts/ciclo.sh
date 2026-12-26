#!/usr/bin/env bash
# Comprueba en GitHub la evidencia de una etapa del ciclo y la muestra en el resumen del pipeline.
#
# uso: ciclo.sh cambio | <paso de lanzamiento.yml, con o sin quién lo hace> | lanzamiento
#
# Las historias, los agentes y el PO dejan su evidencia en la plataforma, que la publica como estados del
# commit del PR. Falla si falta alguna: un cambio que no siguió el ciclo no se presenta como lanzado.
#
# REPETIR lleva el número de un PR ya fusionado para volver a mostrar su ciclo. SOLO_LECTURA=true no toca
# el lanzamiento: solo comprueba que existe.
#
# shellcheck disable=SC2016  # Las expresiones entre comillas simples son de jq.
set -euo pipefail

: "${GITHUB_REPOSITORY:?}" "${GITHUB_SHA:?}" "${GITHUB_OUTPUT:?}" "${GITHUB_STEP_SUMMARY:?}"
SERVIDOR=${GITHUB_SERVER_URL:-https://github.com}
# El trabajo que busca el PR todavía no los tiene.
PR=${PR:-} COMMIT=${COMMIT:-} FUSION=${FUSION:-$GITHUB_SHA}
ESPERA_MAXIMA=${ESPERA_MAXIMA:-900}
INTERVALO=${INTERVALO:-10}

leer() {
  gh api -H "X-GitHub-Api-Version: 2022-11-28" "repos/$GITHUB_REPOSITORY/$1"
}

mostrar() {
  printf '%s\n' "$1" | tee -a "$GITHUB_STEP_SUMMARY"
}

fallar() {
  mostrar "**Falta** · $1"
  echo "::error::$1"
  exit 1
}

omitir() {
  mostrar "**Omitido** · $1"
  echo "::notice title=Ciclo omitido::$1"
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
  mostrar "**$2** · $descripcion"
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

pr_repetido() {
  leer "pulls/$REPETIR" | jq -r 'select(.merged_at != null) | "\(.number) \(.head.sha) \(.merge_commit_sha)"'
}

# Solo la plataforma sabe qué claves son historias suyas: "typescript-7" también lo parece.
sin_historia() {
  local datos
  datos=$(aviso "1 Historia") || fallar "Cambio: GitHub no responde"
  [[ $datos == failure$'\n'"El PR no cita ninguna historia"* ]]
}

cambio() {
  local hallado numero
  if [[ -n ${REPETIR:-} ]]; then
    [[ $REPETIR =~ ^[1-9][0-9]*$ ]] || fallar "Cambio: el PR se indica con su número"
    hallado=$(pr_repetido) || fallar "Cambio: no se pudo leer el PR #$REPETIR"
    [[ -n $hallado ]] || fallar "Cambio: el PR #$REPETIR no está fusionado"
    mostrar "Repetición: solo se lee, no cambia nada."
  else
    # GitHub tarda unos segundos en relacionar el commit con su PR.
    hallado=$(ESPERA_MAXIMA=${ESPERA_PR:-20} esperar pr_fusionado) || {
      [[ $? == 1 ]] || fallar "Cambio: GitHub no responde"
      omitir "Este commit no viene de un pull request: no hay ciclo que mostrar."
      return
    }
    hallado+=" $GITHUB_SHA"
  fi
  read -r numero COMMIT FUSION <<<"$hallado"
  mostrar "Pull request [#$numero]($SERVIDOR/$GITHUB_REPOSITORY/pull/$numero)"
  if sin_historia; then
    omitir "El PR #$numero no cita ninguna historia: las fases del ciclo se omiten y no hay lanzamiento."
    return
  fi
  printf 'pr=%s\ncommit=%s\nfusion=%s\n' "$numero" "$COMMIT" "$FUSION" >>"$GITHUB_OUTPUT"
}

desarrollo() {
  local detalle
  detalle=$(leer "pulls/$PR" | jq -r \
    '"\(.commits) commits, \(.changed_files) archivos, +\(.additions) −\(.deletions)"')
  mostrar "**Desarrollo** · [PR #$PR]($SERVIDOR/$GITHUB_REPOSITORY/pull/$PR): $detalle"
}

# Los pasos de la última CI del PR sobre el commit revisado, por la orden que ejecutan.
exigir_paso() {
  local ejecucion resultado
  ejecucion=$(leer "actions/workflows/ci.yml/runs?head_sha=$COMMIT&event=pull_request&per_page=100" |
    jq -r '.workflow_runs | max_by(.run_number) | .id // empty')
  [[ -n $ejecucion ]] || fallar "$2: la CI no se ejecutó en el commit revisado"
  resultado=$(leer "actions/runs/$ejecucion/jobs?per_page=100" | jq -r --arg paso "Run $1" \
    '[.jobs[].steps[]? | select(.name == $paso or (.name | startswith($paso + " "))) | .conclusion // "sin terminar"]
    | if length == 0 then "sin ejecutar" else (map(select(. != "success")) | first) // "success" end')
  [[ $resultado == success ]] || fallar "$2: \`$1\` no terminó bien en el commit revisado ($resultado)"
  mostrar "**$2** · \`$1\` en [la CI del PR]($SERVIDOR/$GITHUB_REPOSITORY/actions/runs/$ejecucion)"
}

calidad() {
  local pruebas
  pruebas=$(leer "commits/$COMMIT/check-runs?per_page=100")
  jq -e '.total_count == (.check_runs | length) and any(.check_runs[]; .conclusion == "success") and
    all(.check_runs[]; .status == "completed" and (.conclusion | IN("success", "neutral", "skipped")))' \
    <<<"$pruebas" >/dev/null || fallar "CI completa: el commit revisado no pasó todas las comprobaciones"
  mostrar "**CI completa** · $(jq -r '[.check_runs[] | select(.conclusion == "success")] | length' <<<"$pruebas") correctas en el commit revisado"
}

# Vercel avisa con un estado del commit fusionado: "Vercel" o "Vercel – <proyecto>". No siempre crea un
# despliegue en GitHub, así que no se usa como evidencia. Nada mientras alguno siga en marcha.
despliegue() {
  leer "commits/$FUSION/status?per_page=100" | jq -r \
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
  mostrar "**Publicación** · [despliegue en Vercel]($enlace)"
  echo "despliegue=$enlace" >>"$GITHUB_OUTPUT"
}

cierre_correcto() {
  local datos
  datos=$(aviso "5 Cierre") || return
  if [[ $datos == success$'\n'* ]]; then printf '%s' "$datos"; fi
}

cierre() {
  local datos estado descripcion enlace=
  datos=$(esperar despliegue) || fallar "Cierre: la web no se ha publicado a tiempo"
  [[ $datos == success\ * ]] || fallar "Cierre: la web no se publicó"
  datos=$(esperar cierre_correcto) || fallar "Cierre: la plataforma no ha cerrado la historia a tiempo"
  { read -r estado && read -r descripcion && read -r enlace; } <<<"$datos" || true
  mostrar "**Cierre** · $descripcion ($estado)"
  if [[ $enlace == https://* ]]; then echo "web=$enlace" >>"$GITHUB_OUTPUT"; fi
}

descripcion() {
  aviso "$1" | sed -n 2p
}

lanzamiento() {
  local etiqueta="lanzamiento-$PR" titulo notas
  [[ ${ENLACE:-} == https://* ]] || fallar "Lanzamiento: falta el enlace publicado"
  if [[ ${SOLO_LECTURA:-} == true ]]; then
    gh release view "$etiqueta" --repo "$GITHUB_REPOSITORY" >/dev/null ||
      fallar "Lanzamiento: el PR #$PR no tiene ninguno"
    mostrar "**Lanzamiento** · [$etiqueta]($SERVIDOR/$GITHUB_REPOSITORY/releases/tag/$etiqueta), sin cambios · [web]($ENLACE)"
    echo "enlace=$ENLACE" >>"$GITHUB_OUTPUT"
    return
  fi
  titulo=$(leer "pulls/$PR" | jq -r ".title | $LIMPIO")
  notas=$(mktemp)
  cat >"$notas" <<NOTAS
## [$ENLACE]($ENLACE)

| Paso | Quién | Evidencia |
|---|---|---|
| Historia | Persona, con la plataforma en su IDE | $(descripcion "1 Historia") |
| Desarrollo | Persona, con la plataforma en su IDE | [PR #$PR]($SERVIDOR/$GITHUB_REPOSITORY/pull/$PR) |
| Pruebas | GitHub Actions | [Comprobaciones]($SERVIDOR/$GITHUB_REPOSITORY/pull/$PR/checks) |
| Revisión | Agente Revisor | $(descripcion "2 Revisor") |
| Preparación | Agente Lanzador | $(descripcion "3 Lanzador") |
| Autorización | Persona, el PO | $(descripcion "4 Autorización") |
| Publicación | Vercel | [Web publicada]($ENLACE) |
| Cierre | Agente Lanzador | $(descripcion "5 Cierre") |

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
cambio | lanzamiento) "$1" ;;
*"Aprobada por el PO") exigir_aviso "1 Historia" "Historia" ;;
*"Desarrollo") desarrollo ;;
*"Lint") exigir_paso "npm run lint" "Lint" ;;
*"Pruebas") exigir_paso "npm test" "Pruebas" ;;
*"Compilación") exigir_paso "npm run build" "Tipos y compilación" ;;
*"Imagen") exigir_paso "docker build" "Imagen" ;;
*"CI completa") calidad ;;
*"Revisor") exigir_aviso "2 Revisor" "Agente Revisor" ;;
*"Lanzador") exigir_aviso "3 Lanzador" "Agente Lanzador" ;;
*"Autorización del PO") exigir_aviso "4 Autorización" "Autorización del PO" ;;
*"Web en Vercel") publicacion ;;
*"Cierre en Jira") cierre ;;
*)
  echo "paso desconocido: ${1:-}" >&2
  exit 2
  ;;
esac
