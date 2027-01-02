# Changelog

All notable changes to `@ochprince/dsh-model-route` are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Features

- Sort sessions by time, cost, savings or calls with compact pills, and page session, recent-decision and delegation lists ten rows at a time until all are shown.
- Show each session's saved amount instead of its savings rate; long titles truncate with an ellipsis and expose the full title on hover.
- Resolve truncated fallback session titles from their complete source messages through the Host session query service.

## [0.4.4] - 2027-01-01

### Documentation

- Added bilingual README hero banners, cost-dashboard screenshots and a product-focused quick start.
- Added a ModelRoute Discover plugin index and expanded npm metadata for easier discovery.
- Compressed README images to WebP (about 85% smaller) and removed trailing dashboard whitespace.

## [0.4.3] - 2027-01-01

### Features

- **model-route**: link the plugin page to model settings
- **monitor**: compare costs and explore tier usage in a compact dashboard
- **model-route**: edit tiers and prices together and probe primary models

### Fixes

- **model-route**: use shared test endpoint and handle invalid responses

### Documentation

- **model-route**: explain unified settings and model test costs
- **model-route**: remove logo from npm package READMEs

## [0.4.2] - 2027-01-01

### Features

- **model-route**: resize brand mark and color the cost monitor

### Documentation

- **model-route**: show the brand logo in READMEs

## [0.4.1] - 2026-12-31

### Documentation

- **model-route**: make npm the primary install path

## [0.4.0] - 2026-12-31

### Features

- **model-route**: merge gateway, panel, and monitor into one bundle

### Fixes

- **model-route**: unify bundle icon with the cost monitor mark
- **monitor**: attribute shared-model calls from routing decisions
- **llm-model-route**: expose upstream context window on auto

### Documentation

- present ModelRoute as one bundle with two settings surfaces

[Unreleased]: https://github.com/ochprince/model-route/compare/v0.4.4...HEAD
[0.4.4]: https://github.com/ochprince/model-route/compare/v0.4.3...v0.4.4
[0.4.3]: https://github.com/ochprince/model-route/compare/v0.4.2...v0.4.3
[0.4.2]: https://github.com/ochprince/model-route/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/ochprince/model-route/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/ochprince/model-route/releases/tag/v0.4.0
