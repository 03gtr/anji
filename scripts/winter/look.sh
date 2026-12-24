# sculpt both people at once, then photograph the given views: look.sh out.png view view …
cd "$(dirname "$0")/../.." || exit 1
if [ "$SCULPT" != "0" ]; then node scripts/winter/sculpt-people.mjs ryan & node scripts/winter/sculpt-people.mjs anji & wait; fi
node scripts/winter/shot.mjs "$@" 2>&1 | cut -c1-1200 | head -30
