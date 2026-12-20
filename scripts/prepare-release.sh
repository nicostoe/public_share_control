#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Nico Störzbach
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Prepare a release in one step, on an up-to-date main:
# - work out the version from the release tags: the one after the latest final
#   release (patch by default). A release candidate of a higher version that
#   is already out carries on: that version is used,
# - for a final release, if "## [Unreleased]" in CHANGELOG.md is empty, fill
#   it with the pull requests merged since the last release (e.g. the
#   Renovate updates),
# - set the version (scripts/bump-version.sh) and commit "Release X.Y.Z".
# Tagging and pushing are up to the caller: .github/workflows/release.yml does
# both once the commit has passed every check.
#
# usage: scripts/prepare-release.sh [stable|rc] [patch|minor|major]
set -euo pipefail

CHANNEL=${1:-stable}
BUMP=${2:-patch}
cd "$(dirname "$0")/.."
case $CHANNEL in stable | rc) ;; *) echo "The channel is stable or rc, not '$CHANNEL'" >&2; exit 2 ;; esac

LAST=$(git tag -l 'v*' --sort=-v:refname | grep -v -- - | head -n 1 || true)
if [ -z "$LAST" ]; then
	echo "No release tag vX.Y.Z found" >&2
	exit 1
fi
IFS=. read -r MAJOR MINOR PATCH <<< "${LAST#v}"
case $BUMP in
	patch) VERSION=$MAJOR.$MINOR.$((PATCH + 1)) ;;
	minor) VERSION=$MAJOR.$((MINOR + 1)).0 ;;
	major) VERSION=$((MAJOR + 1)).0.0 ;;
	*) echo "The bump is patch, minor or major, not '$BUMP'" >&2; exit 2 ;;
esac

# The highest version with a release candidate, if it goes further.
CANDIDATE=$(git tag -l 'v*-rc.*' | sed -n 's/^v\([0-9]*\.[0-9]*\.[0-9]*\)-rc\.[0-9]*$/\1/p' | sort -V | tail -n 1)
if [ -n "$CANDIDATE" ] && [ "$(printf '%s\n' "$VERSION" "$CANDIDATE" | sort -V | tail -n 1)" = "$CANDIDATE" ]; then
	VERSION=$CANDIDATE
fi

if [ -z "$(git rev-list "$LAST..HEAD")" ]; then
	echo "Nothing to release: no commits since $LAST" >&2
	exit 1
fi

if [ "$CHANNEL" = rc ]; then
	N=$(git tag -l "v$VERSION-rc.*" | sed 's/.*-rc\.//' | sort -n | tail -n 1)
	VERSION=$VERSION-rc.$((${N:-0} + 1))
	if ! scripts/release-notes.sh Unreleased > /dev/null 2>&1; then
		echo "A release candidate needs entries under '## [Unreleased]' in CHANGELOG.md" >&2
		exit 1
	fi
elif ! scripts/release-notes.sh Unreleased > /dev/null 2>&1; then
	ENTRIES=""
	for sha in $(git rev-list --merges --reverse "$LAST..HEAD"); do
		number=$(git log -1 --format=%s "$sha" | sed -n 's/^Merge pull request #\([0-9]*\) .*/\1/p')
		title=$(git log -1 --format=%b "$sha" | head -n 1)
		if [ -n "$number" ] && [ -n "$title" ]; then
			ENTRIES+="- $title (#$number)"$'\n'
		fi
	done
	if [ -z "$ENTRIES" ]; then
		echo "No entries under '## [Unreleased]' in CHANGELOG.md and no pull requests merged since $LAST" >&2
		exit 1
	fi
	ENTRIES="$ENTRIES" awk '
		{ print }
		$0 == "## [Unreleased]" && !done { printf "\n### Changed\n\n%s", ENVIRON["ENTRIES"]; done = 1 }
	' CHANGELOG.md > CHANGELOG.md.tmp
	mv CHANGELOG.md.tmp CHANGELOG.md
fi

scripts/bump-version.sh "$VERSION" > /dev/null
git commit -q -am "Release $VERSION"
echo "$VERSION"
