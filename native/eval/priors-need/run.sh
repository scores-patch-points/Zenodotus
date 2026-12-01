#!/bin/zsh
# run every arm of PREREG.md, three at a time; each arm appends one JSON line per test set to results/<arm>.log
set -u
HERE=${0:a:h}; OUT=$HERE/results; mkdir -p $OUT
HOME_PRIORS=${JANUS_PRIORS:-$HOME/janus-main/priors}
export KHORA_NO_PHAROS_GATE=1 PHAROS_HOME="${PHAROS_HOME:?set PHAROS_HOME to a pharos checkout}" PHAROS=$OUT/pharos PHAROS_CHATTER=$OUT/chatter KHORA_COMPILED_DIR=$OUT/compiled
H=$(mktemp -d)
mk() { mkdir -p $H/$1; for f in $HOME_PRIORS/*; do n=${f:t}; [[ $n == ${~2} ]] && continue; ln -s $f $H/$1/$n; done; }
mk no-counts '(pos-eng.json|pos-en.json|pos-eng-lexicon.json)'
mk no-morphology '(morphology-eng.json)'
mk no-punctuation '(punctuation-eng.json|dotted-eng.json)'
mkdir -p $H/none
run() { local name=$1; shift; echo "start $name $(date +%H:%M:%S)"; "$@" > $OUT/$name.log 2>&1; echo "done $name $? $(date +%H:%M:%S)"; }
pick=${1:-all}
if [[ $pick == all || $pick == parser ]]; then
  KHORA_PRIORS_DIR=$HOME_PRIORS run counts node $HERE/measure.mjs counts &
  KHORA_PRIORS_DIR=$HOME_PRIORS run shipped node $HERE/measure.mjs shipped &
  KHORA_PRIORS_DIR=$HOME_PRIORS run system node $HERE/measure.mjs system
  wait
  for n in 100 500 2000; do for l in nolex lex; do KHORA_PRIORS_DIR=$HOME_PRIORS run train-$n-$l node $HERE/measure.mjs train $n $l & done; wait; done
  for l in nolex lex; do KHORA_PRIORS_DIR=$HOME_PRIORS run train-all-$l node $HERE/measure.mjs train all $l & done; wait
fi
if [[ $pick == all || $pick == reader ]]; then
  KHORA_PRIORS_DIR=$HOME_PRIORS run reader-all node $HERE/measure.mjs reader "all priors" &
  KHORA_PRIORS_DIR=$H/none run reader-none node $HERE/measure.mjs reader "no priors" &
  wait
  for a in no-counts no-morphology no-punctuation; do KHORA_PRIORS_DIR=$H/$a run reader-$a node $HERE/measure.mjs reader "$a" & done; wait
  U=${UD_TREEBANKS:-ud-treebanks}
  KHORA_PRIORS_DIR=$HOME_PRIORS run lang-afr node $HERE/measure.mjs lang afr $U/UD_Afrikaans-AfriBooms/af_afribooms-ud-test.conllu &
  KHORA_PRIORS_DIR=$HOME_PRIORS run lang-tsn node $HERE/measure.mjs lang tsn $U/UD_Tswana-Popapolelo/tn_popapolelo-ud-test.conllu &
  KHORA_PRIORS_DIR=$HOME_PRIORS run lang-grc node $HERE/measure.mjs lang grc $U/UD_Ancient_Greek-PROIEL/grc_proiel-ud-test.conllu &
  wait
fi
rm -r $H/no-counts $H/no-morphology $H/no-punctuation
echo ALL DONE
