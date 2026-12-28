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
   git merge-base --is-ancestor main HEAD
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
 tar --mtime=@0 --owner=0 --group=0 --sort=name -czf "$stage/runtime.tgz" index.html server.js race.js series.js room-life.js protocol.js features.json node_modules/ws
)
if [[ $1 != development ]]; then
 cmp "$stage/runtime.tgz" "$cache/runtime.tgz"
 (cd "$stage/src" && npm run check:live -- https://dev.race.bevsoft.com)
 [[ $(bash scripts/snapshot.sh | digest) == "$revision" ]]
 [[ $(curl -fsS https://dev.race.bevsoft.com/version.json | node -p 'JSON.parse(require("fs").readFileSync(0)).revision') == "$revision" ]]
 if [[ $1 == verify ]]; then echo "Ready to promote $revision"; exit 0; fi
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
"${k[@]}" -n "$ns" apply -f "$stage/deployment.json"
"${k[@]}" -n "$ns" rollout status deployment/tumble-track --timeout=900s
(cd "$stage/src" && npm run check:live -- "https://$host")
gzip -c "$stage/src.tar" > "$stage/bundle.tgz"
mv "$stage/bundle.tgz" "$cache/$revision.tgz"
if [[ $1 == development ]]; then
 mv "$stage/runtime.tgz" "$cache/runtime.tgz"
 label=dev
else
 git branch -f main HEAD
 label=prod
fi
echo "$revision" > "$stage/id"
mv "$stage/id" "$cache/$label.id"
echo "Verified https://$host $revision"
