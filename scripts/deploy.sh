#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
[[ $(git branch --show-current) == develop ]] || { echo 'Use develop'; exit 1; }
cache="$HOME/.cache/mad-dash"
mkdir -p "$cache"
exec 9>"$cache/deploy.lock"
flock -n 9 || { echo 'Deployment in progress'; exit 1; }
stage=$(mktemp -d "$cache/work.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
bash scripts/snapshot.sh > "$stage/src.tar"
digest(){ sha256sum | cut -d' ' -f1; }
revision=$(digest < "$stage/src.tar")
context=context-cluster1-cszouotwbgq
k=(kubectl --context "$context")
image=docker.io/bevdev1/tumble-track:web-8942e32-20261228233424@sha256:4314133a2c36603fed58b5fd7beaf442aa2558a6e9d90926a48f6fde279c4403
case ${1:-} in
 development)
   ns=tumble-track-dev; host=dev.race.bevsoft.com
   if [[ -f "$cache/dev.id" && $(cat "$cache/dev.id") == "$revision" ]]; then exit 0; fi
   sleep 4
   [[ $(bash scripts/snapshot.sh | digest) == "$revision" ]] || exit 1
   ;;
 production|verify)
   ns=tumble-track; host=race.bevsoft.com
   git diff --quiet HEAD -- . || { echo "Commit changes on develop first"; exit 1; }
   release=$(git rev-parse HEAD)
   previous=$(git rev-parse main)
   git merge-base --is-ancestor "$previous" "$release"
   git merge-base --is-ancestor origin/main "$release"
   [[ $(cat "$cache/dev.id") == "$revision" ]] || { echo 'Wait for development to pass'; exit 1; }
   ;;
 *) exit 2;;
esac
mkdir "$stage/src"
tar xf "$stage/src.tar" -C "$stage/src"
(
 cd "$stage/src"
 npm ci --no-audit --no-fund --ignore-scripts
 npm ci --prefix mobile --no-audit --no-fund --ignore-scripts
 npm run build
 npm run release:check
 node build.js --hosted
 tar --mtime=@0 --owner=0 --group=0 --sort=name -czf "$stage/runtime.tgz" index.html media server.js race.js series.js room-life.js protocol.js features.json node_modules/ws
)
[[ $(bash scripts/snapshot.sh | digest) == "$revision" ]] || { echo 'Edits during build. Retry.'; exit 1; }
if [[ $1 != development ]]; then
 cmp "$stage/runtime.tgz" "$cache/runtime.tgz"
 (cd "$stage/src" && npm run check:live -- https://dev.race.bevsoft.com)
 [[ $(bash scripts/snapshot.sh | digest) == "$revision" ]]
 [[ $(curl -fsS https://dev.race.bevsoft.com/version.json | node -p 'JSON.parse(require("fs").readFileSync(0)).revision') == "$revision" ]]
 if [[ $1 == verify ]]; then
   "${k[@]}" -n "$ns" create -f "$stage/src/k8s/deployment.yaml" --dry-run=client -o json |
    node scripts/runtime.cjs production "$revision" "$image" "mad-${revision:0:16}-00" |
    "${k[@]}" -n "$ns" apply --dry-run=server -f -
   sed "s/ENVIRONMENT/production/g" "$stage/src/k8s/assets.template.yaml" | "${k[@]}" -n "$ns" apply --dry-run=server -f -
   echo "Ready to promote $revision"; exit 0
 fi
fi
split -b 640K -d "$stage/runtime.tgz" "$stage/part-"
chunks=()
for part in "$stage"/part-*; do
 name="mad-${revision:0:16}-${part##*-}"
 chunks+=("$name")
 if [[ -z $("${k[@]}" -n "$ns" get configmap "$name" --ignore-not-found -o name) ]]; then
  "${k[@]}" -n "$ns" create configmap "$name" --from-file="$part" --dry-run=client -o json |
  node -e 'let c=JSON.parse(require("fs").readFileSync(0));c.immutable=true;c.metadata.labels={release:"mad-dash"};console.log(JSON.stringify(c))' |
  "${k[@]}" -n "$ns" create -f -
 fi
done
"${k[@]}" -n "$ns" create -f "$stage/src/k8s/deployment.yaml" --dry-run=client -o json |
 node scripts/runtime.cjs "$1" "$revision" "$image" "${chunks[@]}" > "$stage/deployment.json"
if [[ $1 == production ]]; then
 [[ $(git rev-parse HEAD) == "$release" && $(git rev-parse main) == "$previous" ]]
fi
sed "s/ENVIRONMENT/$1/g" "$stage/src/k8s/assets.template.yaml" | "${k[@]}" -n "$ns" apply -f -
"${k[@]}" -n "$ns" apply -f "$stage/deployment.json"
"${k[@]}" -n "$ns" rollout status deployment/tumble-track --timeout=900s
# Kubernetes readiness can precede the ingress route update.
for attempt in {1..15}; do
 if curl -fsS --max-time 6 "https://$host/version.json" | grep -Fq "$revision"; then break; fi
 if [[ $attempt == 15 ]]; then echo "Ingress did not serve the intended release"; exit 1; fi
 sleep 2
done
(cd "$stage/src" && npm run check:live -- "https://$host")
gzip -c "$stage/src.tar" > "$stage/bundle.tgz"
mv "$stage/bundle.tgz" "$cache/$revision.tgz"
if [[ $1 == development ]]; then
 mv "$stage/runtime.tgz" "$cache/runtime.tgz"
 label=dev
else
 git update-ref refs/heads/main "$release" "$previous"
 label=prod
fi
echo "$revision" > "$stage/id"
mv "$stage/id" "$cache/$label.id"
echo "Verified https://$host $revision"
# Retain all bundles used by the current and rollback ReplicaSets.
if [[ $1 == development ]]; then
 "${k[@]}" -n "$ns" get rs -l app=tumble-track -o jsonpath='{range .items[*].spec.template.spec.volumes[*].projected.sources[*]}{.configMap.name}{"\n"}{end}' > "$stage/in-use"
 if grep -q "^mad-${revision:0:16}-" "$stage/in-use"; then
  "${k[@]}" -n "$ns" get configmap -l release=mad-dash -o name | while read -r resource; do
   [[ $resource =~ ^configmap/mad-[a-f0-9]{16}-[0-9]{2}$ ]] || continue
   grep -Fxq "${resource#*/}" "$stage/in-use" || "${k[@]}" -n "$ns" delete "$resource"
  done
 fi
fi
