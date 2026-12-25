# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [1.2.0]

### Changed

- On phones, the "Upload files" button has a full-width row of its own above
  the file list, so it's easier to spot and no longer cuts off the folder name
  in the toolbar. Its colors follow the instance's theming, in light and dark
  mode. On wider screens it stays in the toolbar.

### Fixed

- Cancelling the dialog about existing files no longer reports the upload as
  done.

## [1.1.1]

### Changed

- Update all non-major dependencies (#21)
- Lock file maintenance (#10)
- One release workflow that tags only after all checks passed (#22)
- Update all non-major dependencies (#23)
- Fix Psalm 7.47 error in DiscoveredEntriesController (#25)
- Fix the rejected push in the release workflow (#26)

## [1.1.0]

### Added

- Upload progress for the "Upload files" button: a slim progress bar with the
  estimated time left, in a row of its own below the toolbar. Until now only a
  spinner showed while files uploaded.

### Security

- Updated bundled libraries with known vulnerabilities: DOMPurify 3.5.1,
  fast-xml-parser 5.12.1, follow-redirects 1.16.3 (plus build and test
  tools).

## [1.0.1]

### Changed

- Updated dependencies, including @nextcloud/dialogs 8: error messages now
  appear at the bottom of the page.

## [1.0.0]

First public release, for Nextcloud 34 and 35.

### Added

- Restrict the "New" menu per public folder link: the link's owner chooses
  which entries visitors see, e.g. "New folder", text documents, whiteboards
  or "Add folder description". Works for the entries of any app, also those
  an app registers differently on public pages (e.g. OnlyOffice's), and for
  visitors in any language. Uploading always stays available.
- An "Upload files" button for visitors, right next to "Public share", on
  every screen size. Existing files are handled with Nextcloud's own
  conflict dialog. Upload-only links (file requests) keep Nextcloud's own
  upload page.
- Admin settings (Administration settings → Sharing): entries hidden by
  default on new and untouched links, entries forbidden on all links, and a
  switch for the "Upload files" button. The page lists every "New" menu
  entry, including those other apps add, once an administrator has opened
  the Files app.
